import "server-only";

/**
 * Minimal private object storage adapter shared by the upload modules.
 *
 * With `STORAGE_BUCKET` set, bytes go to any S3-compatible service (Cloudflare
 * R2, AWS S3, Backblaze B2, MinIO) under a random key that never includes user
 * input. Without it, uploads stay on the local disk — fine for development, but
 * lost on hosts with an ephemeral filesystem (for example Render without a
 * disk).
 *
 * There is no public URL either way: files are only reachable through the
 * authenticated download routes.
 */

/** Bucket is set but credentials are incomplete — a configuration mistake. */
export class StorageConfigError extends Error {}

export type ObjectStorageConfig = {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  accessKeyId: string;
  secretAccessKey: string;
};

/** Null means local disk. Set `STORAGE_BUCKET` to switch to object storage. */
export function objectStorage(): ObjectStorageConfig | null {
  const bucket = process.env.STORAGE_BUCKET?.trim();
  if (!bucket) return null;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY?.trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new StorageConfigError(
      "O armazenamento de arquivos está configurado de forma incompleta.",
    );
  }
  return {
    bucket,
    region: process.env.STORAGE_REGION?.trim() || "auto",
    endpoint: process.env.STORAGE_ENDPOINT?.trim() || undefined,
    forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === "true",
    accessKeyId,
    secretAccessKey,
  };
}

let storageClientPromise: Promise<import("@aws-sdk/client-s3").S3Client> | null = null;

/** The SDK is imported lazily so local-disk setups never load it. */
function storageClient(config: ObjectStorageConfig): Promise<import("@aws-sdk/client-s3").S3Client> {
  if (!storageClientPromise) {
    storageClientPromise = import("@aws-sdk/client-s3").then(
      ({ S3Client }) =>
        new S3Client({
          region: config.region,
          endpoint: config.endpoint,
          forcePathStyle: config.forcePathStyle,
          credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
          },
        }),
    );
  }
  return storageClientPromise;
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const config = objectStorage();
  if (!config) throw new Error("Object storage is not configured.");
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  const client = await storageClient(config);
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      ContentLength: body.byteLength,
    }),
  );
}

export async function getObject(key: string): Promise<Buffer> {
  const config = objectStorage();
  if (!config) throw new Error("Object storage is not configured.");
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");
  const client = await storageClient(config);
  const response = await client.send(
    new GetObjectCommand({ Bucket: config.bucket, Key: key }),
  );
  const bytes = await response.Body?.transformToByteArray();
  if (!bytes) throw new Error("Object body is empty.");
  return Buffer.from(bytes);
}

/** A missing remote object is not an error: cleanup must stay best-effort. */
export async function deleteObject(key: string): Promise<void> {
  const config = objectStorage();
  if (!config) throw new Error("Object storage is not configured.");
  const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  const client = await storageClient(config);
  try {
    await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
      ?.httpStatusCode;
    if (status !== 404) throw error;
  }
}
