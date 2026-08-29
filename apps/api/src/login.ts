import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { chromium, type BrowserContext, type Page } from "playwright-core";
import type {
  AccountLoginResponse,
  LoginAttemptResult,
} from "@fc-event/shared";
import { decryptSecret, encryptSecret } from "./crypto.js";
import type { Repository } from "./repository.js";

const LOGIN_URL = "https://fvpl.fconline.garena.vn/user/login";
const EVENT_HOST = "fvpl.fconline.garena.vn";
const DEFAULT_SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;

interface DriverLoginSuccess {
  kind: "success";
  message: string;
  storageState: Awaited<ReturnType<BrowserContext["storageState"]>>;
  sessionExpiresAt: string;
}

interface DriverLoginFailure {
  kind: "login_failed" | "needs_manual_action";
  message: string;
}

export type DriverLoginResult = DriverLoginSuccess | DriverLoginFailure;

export interface LoginDriver {
  login(input: {
    username: string;
    password: string;
    interactive: boolean;
  }): Promise<DriverLoginResult>;
}

export class PlaywrightLoginDriver implements LoginDriver {
  constructor(
    private readonly executablePath = resolveBrowserExecutablePath(),
    private readonly headless = process.env.LOGIN_HEADLESS !== "false",
  ) {}

  async login(input: {
    username: string;
    password: string;
    interactive: boolean;
  }): Promise<DriverLoginResult> {
    if (!this.executablePath) {
      return {
        kind: "login_failed",
        message: "Không tìm thấy Chrome hoặc Edge để chạy đăng nhập tự động.",
      };
    }

    const browser = await chromium.launch({
      executablePath: this.executablePath,
      headless: input.interactive ? false : this.headless,
    });

    try {
      const context = await browser.newContext({
        locale: "vi-VN",
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      await page.goto(LOGIN_URL, { waitUntil: "domcontentloaded", timeout: 30_000 });

      const usernameInput = page.locator('input[type="text"]').first();
      const passwordInput = page.locator('input[type="password"]').first();
      const submitButton = page.locator('button[type="submit"]').first();
      await usernameInput.waitFor({ state: "visible", timeout: 20_000 });
      await passwordInput.waitFor({ state: "visible", timeout: 20_000 });
      await submitButton.waitFor({ state: "visible", timeout: 20_000 });

      await usernameInput.fill(input.username);
      await passwordInput.fill(input.password);
      await submitButton.click();

      const result = await waitForLoginResult(page, context, input.interactive);
      return result;
    } catch (error) {
      return {
        kind: "login_failed",
        message: describeBrowserError(error),
      };
    } finally {
      await browser.close();
    }
  }
}

export class AccountLoginService {
  constructor(
    private readonly repository: Repository,
    private readonly driver: LoginDriver,
    private readonly encryptionKey: string,
  ) {}

  async login(accountId: string, interactive = false): Promise<AccountLoginResponse> {
    const store = await this.repository.read();
    const account = store.accounts.find((item) => item.id === accountId);
    if (!account) throw new AccountNotFoundError();

    const encryptedPassword = store.accountPasswords[accountId];
    if (!encryptedPassword) {
      return this.saveResult(accountId, {
        status: "needs_manual_action",
        message: "Tài khoản chưa có mật khẩu đã mã hóa.",
        lastLoginAt: account.lastLoginAt,
        sessionExpiresAt: null,
        requiresInteractiveLogin: false,
      });
    }

    const password = decryptSecret(encryptedPassword, this.encryptionKey);
    const driverResult = await this.driver.login({
      username: account.username,
      password,
      interactive,
    });

    if (driverResult.kind === "success") {
      const now = new Date().toISOString();
      const loginResult: LoginAttemptResult = {
        status: "active",
        message: driverResult.message,
        lastLoginAt: now,
        sessionExpiresAt: driverResult.sessionExpiresAt,
        requiresInteractiveLogin: false,
      };

      return this.saveResult(accountId, loginResult, {
        encryptedStorageState: encryptSecret(
          JSON.stringify(driverResult.storageState),
          this.encryptionKey,
        ),
        expiresAt: driverResult.sessionExpiresAt,
      });
    }

    return this.saveResult(accountId, {
      status: driverResult.kind,
      message: driverResult.message,
      lastLoginAt: account.lastLoginAt,
      sessionExpiresAt: null,
      requiresInteractiveLogin: driverResult.kind === "needs_manual_action",
    });
  }

  async getStorageState(accountId: string): Promise<unknown | null> {
    const store = await this.repository.read();
    const session = store.accountSessions[accountId];
    if (!session) return null;
    return JSON.parse(decryptSecret(session.encryptedStorageState, this.encryptionKey)) as unknown;
  }

  private async saveResult(
    accountId: string,
    login: LoginAttemptResult,
    session?: { encryptedStorageState: string; expiresAt: string | null },
  ): Promise<AccountLoginResponse> {
    const updatedStore = await this.repository.update((store) => {
      const account = store.accounts.find((item) => item.id === accountId);
      if (!account) throw new AccountNotFoundError();

      account.status = login.status;
      account.lastLoginAt = login.lastLoginAt;
      account.sessionExpiresAt = login.sessionExpiresAt;
      account.lastLoginMessage = login.message;

      if (session) {
        store.accountSessions[accountId] = session;
      } else if (login.status !== "active") {
        delete store.accountSessions[accountId];
      }

      store.activities.unshift({
        id: randomUUID(),
        type: login.status === "active" ? "system" : "warning",
        title: login.status === "active" ? "Đăng nhập tự động thành công" : "Đăng nhập cần chú ý",
        detail: `${account.label} · ${login.message}`,
        createdAt: new Date().toISOString(),
      });
    });

    const account = updatedStore.accounts.find((item) => item.id === accountId);
    if (!account) throw new AccountNotFoundError();
    return { account, login };
  }
}

export class LoginRefreshWorker {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly repository: Repository,
    private readonly loginService: AccountLoginService,
    private readonly intervalMs = Number(process.env.LOGIN_REFRESH_INTERVAL_MS ?? 15 * 60 * 1000),
  ) {}

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => void this.tick(), Math.max(this.intervalMs, 60_000));
    this.timer.unref();
    void this.tick();
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      const store = await this.repository.read();
      const refreshBefore = Date.now() + 30 * 60 * 1000;
      const accountIds = store.accounts
        .filter((account) => {
          if (!account.hasStoredPassword || account.status !== "active") return false;
          if (!account.sessionExpiresAt) return true;
          return new Date(account.sessionExpiresAt).getTime() <= refreshBefore;
        })
        .map((account) => account.id);

      for (const accountId of accountIds) {
        await this.loginService.login(accountId, false);
      }
    } finally {
      this.running = false;
    }
  }
}

export class AccountNotFoundError extends Error {}

async function waitForLoginResult(
  page: Page,
  context: BrowserContext,
  interactive: boolean,
): Promise<DriverLoginResult> {
  const timeoutMs = interactive ? 5 * 60 * 1000 : 60_000;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const currentUrl = new URL(page.url());
    if (
      currentUrl.hostname === EVENT_HOST &&
      !currentUrl.pathname.includes("/user/login") &&
      !currentUrl.pathname.includes("/login/callback")
    ) {
      const storageState = await context.storageState();
      return {
        kind: "success",
        message: "Đã đăng nhập và lưu phiên Garena an toàn.",
        storageState,
        sessionExpiresAt: getSessionExpiry(storageState.cookies),
      };
    }

    const bodyText = await page.locator("body").innerText().catch(() => "");
    if (isInvalidCredentialMessage(bodyText)) {
      return {
        kind: "login_failed",
        message: "Tên đăng nhập hoặc mật khẩu không chính xác.",
      };
    }

    if (await hasHumanVerification(page, bodyText)) {
      if (!interactive) {
        return {
          kind: "needs_manual_action",
          message: "Garena yêu cầu CAPTCHA/OTP; hãy mở phiên đăng nhập để tự xác minh.",
        };
      }
    }

    await page.waitForTimeout(500);
  }

  return {
    kind: interactive ? "needs_manual_action" : "login_failed",
    message: interactive
      ? "Phiên xác minh đã hết thời gian chờ; vui lòng thử lại."
      : "Đăng nhập quá thời gian chờ hoặc Garena chưa phản hồi.",
  };
}

async function hasHumanVerification(page: Page, bodyText: string): Promise<boolean> {
  const challengeSelector = [
    'iframe[src*="captcha" i]',
    '[id*="captcha" i]',
    '[class*="captcha" i]',
    'style[id^="ddStyleCaptchaBody"]',
    'input[autocomplete="one-time-code"]',
  ].join(",");

  if (await page.locator(challengeSelector).count()) return true;
  return /(captcha|mã xác minh|mã xác thực|one[- ]time password|\botp\b)/i.test(bodyText);
}

function isInvalidCredentialMessage(bodyText: string): boolean {
  return /(sai|không đúng|không chính xác).{0,45}(mật khẩu|tài khoản)|(password|account).{0,45}(incorrect|invalid)/i.test(
    bodyText,
  );
}

function getSessionExpiry(cookies: Array<{ expires: number }>): string {
  const nowSeconds = Date.now() / 1000;
  const validExpiries = cookies
    .map((cookie) => cookie.expires)
    .filter((expires) => Number.isFinite(expires) && expires > nowSeconds);
  const latestExpiry = validExpiries.length
    ? Math.min(...validExpiries) * 1000
    : Date.now() + DEFAULT_SESSION_LIFETIME_MS;
  return new Date(latestExpiry).toISOString();
}

function describeBrowserError(error: unknown): string {
  if (!(error instanceof Error)) return "Không thể khởi chạy phiên đăng nhập tự động.";
  if (/timeout/i.test(error.message)) return "Trang đăng nhập Garena phản hồi quá chậm.";
  return "Không thể hoàn tất đăng nhập tự động; vui lòng thử lại.";
}

function resolveBrowserExecutablePath(): string | undefined {
  const candidates = [
    process.env.BROWSER_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter((candidate): candidate is string => Boolean(candidate));

  return candidates.find((candidate) => existsSync(candidate));
}
