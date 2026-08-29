import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import { createApp } from "./app.js";
import { decryptSecret, encryptSecret } from "./crypto.js";
import {
  AccountLoginService,
  type DriverLoginResult,
  type LoginDriver,
} from "./login.js";
import { MemoryRepository } from "./repository.js";

const encryptionKey = "11".repeat(32);

class FakeLoginDriver implements LoginDriver {
  constructor(private readonly result: DriverLoginResult) {}

  async login(): Promise<DriverLoginResult> {
    return this.result;
  }
}

const successfulLogin: DriverLoginResult = {
  kind: "success",
  message: "Đã đăng nhập và lưu phiên Garena an toàn.",
  storageState: {
    cookies: [
      {
        name: "session",
        value: "encrypted-later",
        domain: ".fconline.garena.vn",
        path: "/",
        expires: 2_000_000_000,
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      },
    ],
    origins: [],
  },
  sessionExpiresAt: "2033-05-18T03:33:20.000Z",
};

function createTestContext(result: DriverLoginResult = successfulLogin) {
  const repository = new MemoryRepository();
  const loginService = new AccountLoginService(
    repository,
    new FakeLoginDriver(result),
    encryptionKey,
  );
  return {
    repository,
    app: createApp(repository, { encryptionKey, loginService }),
  };
}

test("GET /api/dashboard hides passwords and sessions", async () => {
  const { app } = createTestContext();
  const response = await request(app).get("/api/dashboard");

  assert.equal(response.status, 200);
  assert.equal(response.body.accounts.length, 3);
  assert.equal("accountPasswords" in response.body, false);
  assert.equal("accountSessions" in response.body, false);
});

test("POST /api/accounts encrypts password and automatically logs in", async () => {
  const { app, repository } = createTestContext();
  const response = await request(app).post("/api/accounts").send({
    label: "Tài khoản mới",
    username: "new-user",
    password: "safe-password",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.account.status, "active");
  assert.equal(response.body.account.hasStoredPassword, true);
  assert.equal(response.body.login.requiresInteractiveLogin, false);

  const store = await repository.read();
  const encryptedPassword = store.accountPasswords[response.body.account.id];
  assert.ok(encryptedPassword);
  assert.notEqual(encryptedPassword, "safe-password");
  assert.equal(decryptSecret(encryptedPassword, encryptionKey), "safe-password");
  assert.ok(store.accountSessions[response.body.account.id]);
});

test("CAPTCHA result requests interactive login without asking for cookies", async () => {
  const { app } = createTestContext({
    kind: "needs_manual_action",
    message: "Garena yêu cầu CAPTCHA/OTP; hãy mở phiên đăng nhập để tự xác minh.",
  });
  const response = await request(app).post("/api/accounts").send({
    label: "Tài khoản xác minh",
    username: "verify-user",
    password: "safe-password",
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.account.status, "needs_manual_action");
  assert.equal(response.body.login.requiresInteractiveLogin, true);
  assert.doesNotMatch(JSON.stringify(response.body), /cookie/i);
});

test("dry-run plans every nested step without executing browser actions", async () => {
  const { app, repository } = createTestContext();
  const dashboard = await repository.read();
  const event = dashboard.events[0];
  const account = dashboard.accounts[0];
  assert.ok(event);
  assert.ok(account);

  const response = await request(app)
    .post(`/api/events/${event.id}/dry-run`)
    .send({ accountId: account.id });

  assert.equal(response.status, 200);
  assert.equal(response.body.mode, "dry-run");
  assert.deepEqual(
    response.body.logs.map((item: { action: string }) => item.action),
    ["goto", "wait_for", "read_text", "if", "click", "wait"],
  );
});

test("AES-GCM rejects payloads decrypted with another key", () => {
  const encrypted = encryptSecret("secret", encryptionKey);
  assert.throws(() => decryptSecret(encrypted, "22".repeat(32)));
});
