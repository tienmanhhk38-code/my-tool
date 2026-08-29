import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { storeSchema, type Store } from "@fc-event/shared";
import { seedStore } from "./seed.js";

export interface StoredAccountSession {
  encryptedStorageState: string;
  expiresAt: string | null;
}

export interface PersistedStore extends Store {
  accountPasswords: Record<string, string>;
  accountSessions: Record<string, StoredAccountSession>;
}

const cloneSeed = (): PersistedStore => ({
  ...structuredClone(seedStore),
  accountPasswords: {},
  accountSessions: {},
});

export interface Repository {
  read(): Promise<PersistedStore>;
  update(mutator: (store: PersistedStore) => void): Promise<PersistedStore>;
}

export class FileRepository implements Repository {
  private writeQueue = Promise.resolve();

  constructor(private readonly filePath: string) {}

  async read(): Promise<PersistedStore> {
    try {
      const raw = JSON.parse(await readFile(this.filePath, "utf8")) as unknown;
      const candidate = raw as Partial<PersistedStore> & {
        accounts?: Array<Record<string, unknown>>;
      };
      const storedPasswords = candidate.accountPasswords ?? {};
      const migratedCandidate = {
        ...candidate,
        accounts: candidate.accounts?.map((account) => {
          const hasStoredPassword =
            typeof account.id === "string" && Boolean(storedPasswords[account.id]);
          return {
            ...account,
            status: hasStoredPassword ? account.status : "needs_manual_action",
            hasStoredPassword,
            lastLoginAt: hasStoredPassword ? account.lastLoginAt ?? null : null,
            sessionExpiresAt: hasStoredPassword ? account.sessionExpiresAt ?? null : null,
            lastLoginMessage: hasStoredPassword
              ? account.lastLoginMessage ?? null
              : "Chưa có mật khẩu; hãy tạo lại tài khoản",
          };
        }),
      };
      const publicStore = storeSchema.parse(migratedCandidate);
      const migratedStore: PersistedStore = {
        ...publicStore,
        accountPasswords: storedPasswords,
        accountSessions: candidate.accountSessions ?? {},
      };
      const legacyRecord = raw as {
        accountSecrets?: unknown;
        accounts?: Array<Record<string, unknown>>;
      };
      const hasLegacyLoginData =
        "accountSecrets" in legacyRecord ||
        legacyRecord.accounts?.some(
          (account) => "loginMethod" in account || "hasStoredSecret" in account,
        );
      const hasStaleSessionMetadata = legacyRecord.accounts?.some(
        (account) =>
          account.hasStoredPassword === false &&
          (account.lastLoginAt != null || account.sessionExpiresAt != null),
      );
      if (hasLegacyLoginData || hasStaleSessionMetadata) await this.persist(migratedStore);
      return migratedStore;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }

      const initialStore = cloneSeed();
      await this.persist(initialStore);
      return initialStore;
    }
  }

  async update(mutator: (store: PersistedStore) => void): Promise<PersistedStore> {
    let updated!: PersistedStore;

    this.writeQueue = this.writeQueue.then(async () => {
      const store = await this.read();
      mutator(store);
      storeSchema.parse(store);
      await this.persist(store);
      updated = store;
    });

    await this.writeQueue;
    return updated;
  }

  private async persist(store: PersistedStore): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    await writeFile(tempPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
    await rename(tempPath, this.filePath);
  }
}

export class MemoryRepository implements Repository {
  private store: PersistedStore;

  constructor(initialStore: Store = seedStore) {
    this.store = {
      ...structuredClone(initialStore),
      accountPasswords: {},
      accountSessions: {},
    };
  }

  async read(): Promise<PersistedStore> {
    return structuredClone(this.store);
  }

  async update(mutator: (store: PersistedStore) => void): Promise<PersistedStore> {
    const nextStore = structuredClone(this.store);
    mutator(nextStore);
    storeSchema.parse(nextStore);
    this.store = nextStore;
    return structuredClone(this.store);
  }
}
