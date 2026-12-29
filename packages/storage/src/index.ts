import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export type StoredObject = {
  key: string;
  checksum: string;
  bytes: number;
};

function clientFromEnv(): S3Client | null {
  if (!process.env.S3_ENDPOINT || !process.env.S3_ACCESS_KEY || !process.env.S3_SECRET_KEY) return null;
  return new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY,
      secretAccessKey: process.env.S3_SECRET_KEY,
    },
  });
}

export function storageConfigured(): boolean {
  return clientFromEnv() !== null;
}

async function ensureBucket(client: S3Client, bucket: string) {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await client.send(new CreateBucketCommand({ Bucket: bucket }));
  }
}

export async function putFile(key: string, filePath: string, contentType: string): Promise<StoredObject> {
  const client = clientFromEnv();
  if (!client) throw new Error("Object storage is not configured.");
  const bucket = process.env.S3_BUCKET ?? "pulsedesk";
  await ensureBucket(client, bucket);
  const body = await readFile(filePath);
  const checksum = createHash("sha256").update(body).digest("hex");
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: { checksum },
    }),
  );
  const verified = await getObject(key);
  if (!verified || verified.checksum !== checksum) {
    throw new Error(`Checksum mismatch after upload of ${key}`);
  }
  return { key, checksum, bytes: body.byteLength };
}

export async function getObject(key: string): Promise<{ body: Buffer; contentType: string; checksum: string } | null> {
  const client = clientFromEnv();
  if (!client) return null;
  const bucket = process.env.S3_BUCKET ?? "pulsedesk";
  try {
    const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const bytes = Buffer.from(await result.Body!.transformToByteArray());
    return {
      body: bytes,
      contentType: result.ContentType ?? "application/octet-stream",
      checksum: createHash("sha256").update(bytes).digest("hex"),
    };
  } catch {
    return null;
  }
}

export async function objectExists(key: string): Promise<boolean> {
  const client = clientFromEnv();
  if (!client) return false;
  try {
    await client.send(new HeadObjectCommand({ Bucket: process.env.S3_BUCKET ?? "pulsedesk", Key: key }));
    return true;
  } catch {
    return false;
  }
}
