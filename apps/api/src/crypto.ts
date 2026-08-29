import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ALGORITHM = "aes-256-gcm";

export function encryptSecret(secret: string, keyHex: string | undefined): string {
  const key = parseKey(keyHex);

  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [iv, tag, encrypted].map((part) => part.toString("base64url")).join(".");
}

export function decryptSecret(payload: string, keyHex: string | undefined): string {
  const key = parseKey(keyHex);
  const parts = payload.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error("Dữ liệu mã hóa không hợp lệ.");
  }

  const [ivPart, tagPart, encryptedPart] = parts as [string, string, string];
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedPart, "base64url")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

export async function getOrCreateEncryptionKey(
  keyFilePath: string,
  configuredKey = process.env.ENCRYPTION_KEY,
): Promise<string> {
  if (configuredKey) {
    parseKey(configuredKey);
    return configuredKey;
  }

  try {
    const storedKey = (await readFile(keyFilePath, "utf8")).trim();
    parseKey(storedKey);
    return storedKey;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  await mkdir(path.dirname(keyFilePath), { recursive: true });
  const generatedKey = randomBytes(32).toString("hex");
  try {
    await writeFile(keyFilePath, `${generatedKey}\n`, { encoding: "utf8", flag: "wx", mode: 0o600 });
    return generatedKey;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const storedKey = (await readFile(keyFilePath, "utf8")).trim();
    parseKey(storedKey);
    return storedKey;
  }
}

function parseKey(keyHex: string | undefined): Buffer {
  if (!keyHex || !/^[a-fA-F0-9]{64}$/.test(keyHex)) {
    throw new Error("ENCRYPTION_KEY phải gồm đúng 64 ký tự hex.");
  }

  return Buffer.from(keyHex, "hex");
}
