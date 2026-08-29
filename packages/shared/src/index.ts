import { z } from "zod";

export const accountStatusSchema = z.enum([
  "active",
  "login_failed",
  "needs_manual_action",
]);

export const accountSchema = z.object({
  id: z.string().uuid(),
  label: z.string().min(1).max(80),
  username: z.string().min(1).max(120),
  status: accountStatusSchema,
  lastLoginAt: z.string().datetime().nullable(),
  sessionExpiresAt: z.string().datetime().nullable(),
  hasStoredPassword: z.boolean(),
  lastLoginMessage: z.string().nullable(),
});

const selectorCandidatesSchema = z.array(z.string().min(1)).min(1).max(10);

const gotoStepSchema = z.object({
  action: z.literal("goto"),
  url: z.string().url(),
});

const waitForStepSchema = z.object({
  action: z.literal("wait_for"),
  selector_candidates: selectorCandidatesSchema,
  timeout: z.number().int().min(100).max(60_000),
});

const clickStepSchema = z.object({
  action: z.literal("click"),
  selector_candidates: selectorCandidatesSchema,
});

const readTextStepSchema = z.object({
  action: z.literal("read_text"),
  selector_candidates: selectorCandidatesSchema,
  save_as: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
});

const waitStepSchema = z.object({
  action: z.literal("wait"),
  ms: z.number().int().min(0).max(30_000),
});

type AutomationStepInput =
  | z.infer<typeof gotoStepSchema>
  | z.infer<typeof waitForStepSchema>
  | z.infer<typeof clickStepSchema>
  | z.infer<typeof readTextStepSchema>
  | z.infer<typeof waitStepSchema>
  | {
      action: "if";
      condition: string;
      then: AutomationStepInput[];
    };

export const automationStepSchema: z.ZodType<AutomationStepInput> = z.lazy(() =>
  z.discriminatedUnion("action", [
    gotoStepSchema,
    waitForStepSchema,
    clickStepSchema,
    readTextStepSchema,
    waitStepSchema,
    z.object({
      action: z.literal("if"),
      condition: z.string().min(1).max(200),
      then: z.array(automationStepSchema).max(30),
    }),
  ]),
);

export const eventConfigSchema = z.object({
  event_id: z.string().min(1).max(100),
  config_version: z.literal(1),
  flow: z.literal("claim_rewards"),
  steps: z.array(automationStepSchema).min(1).max(50),
});

export const eventSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120),
  url: z.string().url(),
  status: z.enum(["active", "ended"]),
  config: eventConfigSchema,
  configVersion: z.number().int().positive(),
  endsAt: z.string().datetime().nullable(),
});

export const accountEventSchema = z.object({
  accountId: z.string().uuid(),
  eventId: z.string().uuid(),
  autoClaimEnabled: z.boolean(),
});

export const eventStatusSchema = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  eventId: z.string().uuid(),
  turnsAvailable: z.number().int().min(0),
  missionsCompleted: z.number().int().min(0),
  missionsTotal: z.number().int().positive(),
  lastChecked: z.string().datetime().nullable(),
  lastClaimed: z.string().datetime().nullable(),
  lastError: z.string().nullable(),
});

export const activitySchema = z.object({
  id: z.string().uuid(),
  type: z.enum(["check", "claim", "warning", "system"]),
  title: z.string(),
  detail: z.string(),
  createdAt: z.string().datetime(),
});

export const storeSchema = z.object({
  accounts: z.array(accountSchema),
  events: z.array(eventSchema),
  mappings: z.array(accountEventSchema),
  statuses: z.array(eventStatusSchema),
  activities: z.array(activitySchema),
});

export type Account = z.infer<typeof accountSchema>;
export type EventDefinition = z.infer<typeof eventSchema>;
export type EventConfig = z.infer<typeof eventConfigSchema>;
export type AutomationStep = z.infer<typeof automationStepSchema>;
export type AccountEvent = z.infer<typeof accountEventSchema>;
export type EventStatus = z.infer<typeof eventStatusSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Store = z.infer<typeof storeSchema>;

export interface DashboardData extends Store {
  generatedAt: string;
}

export interface DryRunLog {
  step: string;
  action: AutomationStep["action"];
  status: "planned" | "skipped";
  message: string;
}

export interface DryRunResult {
  mode: "dry-run";
  eventId: string;
  accountId: string;
  startedAt: string;
  completedAt: string;
  logs: DryRunLog[];
}

export interface LoginAttemptResult {
  status: Account["status"];
  message: string;
  lastLoginAt: string | null;
  sessionExpiresAt: string | null;
  requiresInteractiveLogin: boolean;
}

export interface AccountLoginResponse {
  account: Account;
  login: LoginAttemptResult;
}
