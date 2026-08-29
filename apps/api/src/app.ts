import { randomUUID } from "node:crypto";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import {
  eventConfigSchema,
  type Account,
  type EventDefinition,
} from "@fc-event/shared";
import { z } from "zod";
import { encryptSecret } from "./crypto.js";
import { runDryRun } from "./dry-run.js";
import {
  AccountLoginService,
  AccountNotFoundError,
} from "./login.js";
import type { Repository } from "./repository.js";

const createAccountSchema = z.object({
  label: z.string().trim().min(1).max(80),
  username: z.string().trim().min(1).max(120),
  password: z.string().min(6).max(256),
});

const createEventSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: z.string().url(),
  endsAt: z.string().datetime().nullable().optional(),
  config: eventConfigSchema.optional(),
});

const mappingSchema = z.object({
  accountId: z.string().uuid(),
  eventId: z.string().uuid(),
  autoClaimEnabled: z.boolean(),
});

const dryRunRequestSchema = z.object({
  accountId: z.string().uuid(),
});

const loginRequestSchema = z.object({
  interactive: z.boolean().optional().default(false),
});

interface AppDependencies {
  encryptionKey: string;
  loginService: AccountLoginService;
}

export function createApp(repository: Repository, dependencies: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:5173" }));
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok", mode: "safe-dry-run", timestamp: new Date().toISOString() });
  });

  app.get("/api/dashboard", async (_request, response) => {
    const store = await repository.read();
    const {
      accountPasswords: _accountPasswords,
      accountSessions: _accountSessions,
      ...dashboard
    } = store;
    response.json({ ...dashboard, generatedAt: new Date().toISOString() });
  });

  app.post("/api/accounts", async (request, response) => {
    const input = createAccountSchema.parse(request.body);
    const id = randomUUID();
    const encryptedPassword = encryptSecret(input.password, dependencies.encryptionKey);

    const account: Account = {
      id,
      label: input.label,
      username: input.username,
      status: "needs_manual_action",
      lastLoginAt: null,
      sessionExpiresAt: null,
      hasStoredPassword: true,
      lastLoginMessage: "Đang chờ đăng nhập tự động",
    };

    await repository.update((store) => {
      store.accounts.push(account);
      store.accountPasswords[id] = encryptedPassword;
      store.activities.unshift({
        id: randomUUID(),
        type: "system",
        title: "Đã thêm tài khoản",
        detail: `${account.label} đang khởi tạo phiên đăng nhập tự động`,
        createdAt: new Date().toISOString(),
      });
    });

    const loginResponse = await dependencies.loginService.login(id, false);
    response.status(201).json(loginResponse);
  });

  app.post("/api/accounts/:accountId/login", async (request, response) => {
    const input = loginRequestSchema.parse(request.body ?? {});
    const result = await dependencies.loginService.login(
      request.params.accountId,
      input.interactive,
    );
    response.json(result);
  });

  app.post("/api/events", async (request, response) => {
    const input = createEventSchema.parse(request.body);
    const id = randomUUID();
    const eventKey = `event_${id.slice(0, 8)}`;
    const event: EventDefinition = {
      id,
      name: input.name,
      url: input.url,
      status: "active",
      configVersion: 1,
      endsAt: input.endsAt ?? null,
      config:
        input.config ??
        eventConfigSchema.parse({
          event_id: eventKey,
          config_version: 1,
          flow: "claim_rewards",
          steps: [{ action: "goto", url: input.url }],
        }),
    };

    await repository.update((store) => {
      store.events.push(event);
      store.activities.unshift({
        id: randomUUID(),
        type: "system",
        title: "Đã tạo sự kiện",
        detail: `${event.name} có config v1 và chỉ chạy dry-run`,
        createdAt: new Date().toISOString(),
      });
    });

    response.status(201).json(event);
  });

  app.put("/api/mappings", async (request, response) => {
    const input = mappingSchema.parse(request.body);
    const store = await repository.update((currentStore) => {
      const account = currentStore.accounts.find((item) => item.id === input.accountId);
      const event = currentStore.events.find((item) => item.id === input.eventId);
      if (!account || !event) throw new MissingResourceError();

      const existing = currentStore.mappings.find(
        (item) => item.accountId === input.accountId && item.eventId === input.eventId,
      );

      if (existing) {
        existing.autoClaimEnabled = input.autoClaimEnabled;
      } else {
        currentStore.mappings.push(input);
      }
    });

    const mapping = store.mappings.find(
      (item) => item.accountId === input.accountId && item.eventId === input.eventId,
    );
    response.json(mapping);
  });

  app.post("/api/events/:eventId/dry-run", async (request, response) => {
    const { accountId } = dryRunRequestSchema.parse(request.body);
    const store = await repository.read();
    const event = store.events.find((item) => item.id === request.params.eventId);
    const account = store.accounts.find((item) => item.id === accountId);
    if (!event || !account) throw new MissingResourceError();

    const result = runDryRun(event.config, event.id, account.id);
    await repository.update((currentStore) => {
      currentStore.activities.unshift({
        id: randomUUID(),
        type: "check",
        title: "Dry-run hoàn tất",
        detail: `${event.name} · ${account.label} · ${result.logs.length} bước`,
        createdAt: result.completedAt,
      });
    });

    response.json(result);
  });

  app.use((_request, response) => {
    response.status(404).json({ message: "Không tìm thấy endpoint." });
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof z.ZodError) {
      response.status(400).json({ message: "Dữ liệu không hợp lệ.", issues: error.issues });
      return;
    }

    if (error instanceof MissingResourceError) {
      response.status(404).json({ message: "Không tìm thấy tài khoản hoặc sự kiện." });
      return;
    }

    if (error instanceof AccountNotFoundError) {
      response.status(404).json({ message: "Không tìm thấy tài khoản." });
      return;
    }

    if (error instanceof Error && error.message.startsWith("ENCRYPTION_KEY")) {
      response.status(400).json({ message: error.message });
      return;
    }

    console.error(error);
    response.status(500).json({ message: "Lỗi máy chủ nội bộ." });
  };

  app.use(errorHandler);
  return app;
}

class MissingResourceError extends Error {}
