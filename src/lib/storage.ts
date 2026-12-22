import "server-only";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";

// File storage behind a small interface. Local dev writes to ./uploads (gitignored).
// For production, add an S3-compatible implementation of StorageProvider and select it here
// when STORAGE_BUCKET is set.
export interface StorageProvider {
  readonly name: string;
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

// Vercel's file system is read-only except the temp folder, so deploys keep uploads and recordings there.
// They are temporary (lost when the server restarts). TODO: add a Vercel Blob or S3 StorageProvider for real use.
const ROOT = process.env.VERCEL ? path.join(tmpdir(), "lawgic-uploads") : path.resolve(process.cwd(), "uploads");

class LocalStorage implements StorageProvider {
  readonly name = "local";
  private resolve(key: string) {
    const p = path.resolve(ROOT, key);
    if (!p.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
    return p;
  }
  async put(key: string, data: Buffer) {
    const p = this.resolve(key);
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, data);
  }
  async get(key: string) { return readFile(this.resolve(key)); }
  async remove(key: string) { await unlink(this.resolve(key)).catch(() => {}); }
}

export const storage: StorageProvider = new LocalStorage();

/** Builds a storage key scoped to the firm; the original filename is kept only as a sanitized suffix. */
export function storageKey(firmId: string, kind: "documents" | "audio" | "hearings", filename: string) {
  const safe = filename.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80) || "file";
  return `${firmId}/${kind}/${randomBytes(12).toString("hex")}-${safe}`;
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
