import "server-only";

import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  deleteObject,
  getObject,
  objectStorage,
  putObject,
  StorageConfigError,
  type ObjectStorageConfig,
} from "@/lib/storage/object-storage";

/**
 * Private storage for organization verification documents.
 *
 * With `STORAGE_BUCKET` set, bytes go to an S3-compatible bucket under a random
 * key; without it they live outside `public/`, under
 * `.data/organization-documents` (development only: the disk is ephemeral on
 * hosts like Render). The name never contains user input. Only the organization
 * owner and the platform team reach the bytes, through an authenticated route.
 *
 * The upload is checked against the declared format's signature (magic bytes),
 * so a renamed executable is rejected. This is format validation, not malware
 * scanning: the interface states that no antivirus runs at this stage.
 */

export const ORGANIZATION_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ORGANIZATION_DOCUMENT_MAX_PER_ORGANIZATION = 6;
export const ORGANIZATION_DOCUMENT_FORMATS = "PDF, PNG ou JPG";

const storageRoot = path.join(process.cwd(), ".data", "organization-documents");

type AllowedType = { mimeType: string; signature: number[] };

const ALLOWED_TYPES: Record<string, AllowedType> = {
  ".pdf": { mimeType: "application/pdf", signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  ".png": {
    mimeType: "image/png",
    signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
  ".jpg": { mimeType: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
  ".jpeg": { mimeType: "image/jpeg", signature: [0xff, 0xd8, 0xff] },
};

export class OrganizationDocumentError extends Error {}

/** Null means local disk; a bad credential pair becomes a user-facing error. */
function remoteStorage(): ObjectStorageConfig | null {
  try {
    return objectStorage();
  } catch (error) {
    if (error instanceof StorageConfigError) {
      throw new OrganizationDocumentError(error.message);
    }
    throw error;
  }
}

export function sanitizeDocumentName(value: string): string {
  const base = value.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f"\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return cleaned || "documento";
}

function matchesSignature(buffer: Buffer, signature: number[]): boolean {
  if (buffer.length < signature.length) return false;
  return signature.every((byte, index) => buffer[index] === byte);
}

export type StoredOrganizationDocument = {
  name: string;
  storedName: string;
  mimeType: string;
  size: number;
};

export async function saveOrganizationDocument(
  file: File,
): Promise<StoredOrganizationDocument> {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
    throw new OrganizationDocumentError("Selecione um arquivo para enviar.");
  }
  if (file.size > ORGANIZATION_DOCUMENT_MAX_BYTES) {
    throw new OrganizationDocumentError("O documento pode ter no máximo 10 MB.");
  }

  const name = sanitizeDocumentName(file.name || "documento");
  const extension = path.extname(name).toLowerCase();
  const type = ALLOWED_TYPES[extension];
  if (!type) {
    throw new OrganizationDocumentError(
      `Formato não aceito. Envie ${ORGANIZATION_DOCUMENT_FORMATS}.`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.byteLength === 0) {
    throw new OrganizationDocumentError("O arquivo está vazio.");
  }
  if (buffer.byteLength > ORGANIZATION_DOCUMENT_MAX_BYTES) {
    throw new OrganizationDocumentError("O documento pode ter no máximo 10 MB.");
  }
  if (!matchesSignature(buffer, type.signature)) {
    throw new OrganizationDocumentError(
      "O conteúdo do arquivo não corresponde ao formato informado.",
    );
  }

  const storedName = `${randomBytes(16).toString("hex")}${extension}`;
  const remote = remoteStorage();

  if (remote) {
    try {
      await putObject(storedName, buffer, type.mimeType);
    } catch (error) {
      console.error("[organization-documents] upload failed", storedName, error);
      throw new OrganizationDocumentError("Não foi possível armazenar o documento.");
    }
    return { name, storedName, mimeType: type.mimeType, size: buffer.byteLength };
  }

  const target = path.join(storageRoot, storedName);
  if (path.dirname(target) !== storageRoot) {
    throw new OrganizationDocumentError("Não foi possível armazenar o documento.");
  }

  await mkdir(storageRoot, { recursive: true });
  await writeFile(target, buffer, { flag: "wx", mode: 0o600 });

  return { name, storedName, mimeType: type.mimeType, size: buffer.byteLength };
}

export async function readOrganizationDocument(storedName: string): Promise<Buffer> {
  if (!/^[a-f0-9]{32}\.[a-z]+$/.test(storedName)) {
    throw new OrganizationDocumentError("Documento inválido.");
  }

  const remote = remoteStorage();
  if (remote) {
    try {
      return await getObject(storedName);
    } catch (error) {
      console.error("[organization-documents] download failed", storedName, error);
      throw new OrganizationDocumentError("Documento não encontrado.");
    }
  }

  return readFile(path.join(storageRoot, storedName));
}

/** Best-effort cleanup: a missing file must not break the caller. */
export async function removeOrganizationDocument(storedName: string): Promise<void> {
  if (!/^[a-f0-9]{32}\.[a-z]+$/.test(storedName)) return;

  const remote = remoteStorage();
  if (remote) {
    try {
      await deleteObject(storedName);
    } catch (error) {
      console.error("[organization-documents] failed to remove", storedName, error);
    }
    return;
  }

  try {
    await unlink(path.join(storageRoot, storedName));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error("[organization-documents] failed to remove", storedName, error);
    }
  }
}

/** Header-safe fallback plus RFC 5987 name for non-ASCII originals. */
export function documentContentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function formatDocumentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}
