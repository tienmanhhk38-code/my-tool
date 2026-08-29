import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { getOrCreateEncryptionKey } from "./crypto.js";
import {
  AccountLoginService,
  LoginRefreshWorker,
  PlaywrightLoginDriver,
} from "./login.js";
import { FileRepository } from "./repository.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultDataFile = path.resolve(currentDir, "../data/store.json");
const dataFile = process.env.DATA_FILE ? path.resolve(process.env.DATA_FILE) : defaultDataFile;

async function startServer() {
  const repository = new FileRepository(dataFile);
  const encryptionKey = await getOrCreateEncryptionKey(
    path.join(path.dirname(dataFile), ".encryption-key"),
  );
  const loginService = new AccountLoginService(
    repository,
    new PlaywrightLoginDriver(),
    encryptionKey,
  );
  const worker = new LoginRefreshWorker(repository, loginService);
  const app = createApp(repository, { encryptionKey, loginService });
  const port = Number(process.env.PORT ?? 4000);

  app.listen(port, () => {
    worker.start();
    console.log(`FC Event Ops API đang chạy tại http://localhost:${port}`);
  });
}

void startServer().catch((error) => {
  console.error("Không thể khởi động API:", error);
  process.exitCode = 1;
});
