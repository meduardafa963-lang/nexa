import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  PROJECT_FILE_FORMATS,
  PROJECT_FILE_MAX_BYTES,
  PROJECT_FILE_TYPES,
} from "@/lib/constants/projects";
import {
  deleteObject,
  getObject,
  objectStorage,
  putObject,
  StorageConfigError,
  type ObjectStorageConfig,
} from "@/lib/storage/object-storage";

/**
 * Private storage for project attachments.
 *
 * With `STORAGE_BUCKET` set, bytes go to any S3-compatible bucket (Cloudflare
 * R2, AWS S3, Backblaze B2, MinIO) under a random key that never includes user
 * input. Without it, bytes go to the local disk (`.data/project-files`), which
 * is fine for development but is lost on hosts with an ephemeral filesystem
 * (for example Render without a disk).
 *
 * There is no public URL either way: files are only reachable through the
 * authenticated download route, which verifies project membership.
 */

/** Extension → content type. The extension is the only trusted signal. */
const ALLOWED_TYPES = PROJECT_FILE_TYPES;

const storageRoot = path.join(process.cwd(), ".data", "project-files");

/** Random 16-byte name plus the extension validated above. */
const STORED_NAME = /^[a-f0-9]{32}\.[a-z0-9]+$/;

export class ProjectFileError extends Error {}

/** Null means local disk; a bad credential pair becomes a user-facing error. */
function remoteStorage(): ObjectStorageConfig | null {
  try {
    return objectStorage();
  } catch (error) {
    if (error instanceof StorageConfigError) throw new ProjectFileError(error.message);
    throw error;
  }
}

/** Keep a readable original name, without paths or header-breaking characters. */
export function sanitizeFileName(value: string): string {
  const base = value.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    // Control characters and anything that could break a header.
    .replace(/[\u0000-\u001f\u007f"\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "arquivo";
}

function typeForName(name: string): { extension: string; mimeType: string } | null {
  const extension = path.extname(name).toLowerCase();
  const mimeType = ALLOWED_TYPES[extension];
  return mimeType ? { extension, mimeType } : null;
}

export type StoredProjectFile = {
  name: string;
  storedName: string;
  mimeType: string;
  size: number;
};

export async function saveProjectFile(file: File): Promise<StoredProjectFile> {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
    throw new ProjectFileError("Selecione um arquivo para enviar.");
  }
  if (file.size > PROJECT_FILE_MAX_BYTES) {
    throw new ProjectFileError("O arquivo pode ter no máximo 10 MB.");
  }

  const name = sanitizeFileName(file.name || "arquivo");
  const type = typeForName(name);
  if (!type) {
    throw new ProjectFileError(`Formato não aceito. Envie ${PROJECT_FILE_FORMATS}.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength === 0) {
    throw new ProjectFileError("O arquivo está vazio.");
  }
  if (buffer.byteLength > PROJECT_FILE_MAX_BYTES) {
    throw new ProjectFileError("O arquivo pode ter no máximo 10 MB.");
  }

  const storedName = `${randomBytes(16).toString("hex")}${type.extension}`;
  const remote = remoteStorage();

  if (remote) {
    try {
      await putObject(storedName, buffer, type.mimeType);
    } catch (error) {
      console.error("[project-files] upload failed", storedName, error);
      throw new ProjectFileError("Não foi possível armazenar o arquivo.");
    }
    return { name, storedName, mimeType: type.mimeType, size: buffer.byteLength };
  }

  const target = path.join(storageRoot, storedName);
  if (path.dirname(target) !== storageRoot) {
    throw new ProjectFileError("Não foi possível armazenar o arquivo.");
  }

  await mkdir(storageRoot, { recursive: true });
  await writeFile(target, buffer, { flag: "wx", mode: 0o600 });

  return { name, storedName, mimeType: type.mimeType, size: buffer.byteLength };
}

export async function readProjectFile(storedName: string): Promise<Buffer> {
  if (!STORED_NAME.test(storedName)) {
    throw new ProjectFileError("Arquivo inválido.");
  }

  const remote = remoteStorage();
  if (remote) {
    try {
      return await getObject(storedName);
    } catch (error) {
      console.error("[project-files] download failed", storedName, error);
      throw new ProjectFileError("Arquivo não encontrado.");
    }
  }

  return readFile(path.join(storageRoot, storedName));
}

/** Best-effort cleanup: a missing file must not break the caller. */
export async function removeProjectFile(storedName: string): Promise<void> {
  if (!STORED_NAME.test(storedName)) return;

  const remote = remoteStorage();
  if (remote) {
    try {
      await deleteObject(storedName);
    } catch (error) {
      console.error("[project-files] failed to remove", storedName, error);
    }
    return;
  }

  try {
    await unlink(path.join(storageRoot, storedName));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") console.error("[project-files] failed to remove", storedName, error);
  }
}

/** Header-safe fallback plus RFC 5987 name for non-ASCII originals. */
export function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}
