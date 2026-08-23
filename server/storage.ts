import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ENV } from "./_core/env";

function getStorageConfig() {
  const region = ENV.awsRegion;
  const accessKeyId = ENV.awsAccessKeyId;
  const secretAccessKey = ENV.awsSecretAccessKey;
  const bucket = ENV.awsS3Bucket;

  if (!region || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      "Storage config missing: AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_S3_BUCKET are required",
    );
  }

  return { region, accessKeyId, secretAccessKey, bucket };
}

function getClient() {
  const { region, accessKeyId, secretAccessKey } = getStorageConfig();

  return new S3Client({
    region,
    endpoint: `https://${region}.digitaloceanspaces.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");

  if (lastDot === -1) return `${relKey}_${hash}`;

  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const { bucket } = getStorageConfig();
  const client = getClient();
  const key = appendHashSuffix(normalizeKey(relKey));

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: data,
      ContentType: contentType,
    }),
  );

  return {
    key,
    url: `https://www.sonesaye.com/manus-storage/${key}`,
  };
}

export async function storageGet(
  relKey: string,
): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);

  return {
    key,
    url: `https://www.sonesaye.com/manus-storage/${key}`,
  };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const { bucket } = getStorageConfig();
  const client = getClient();
  const key = normalizeKey(relKey);

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
    { expiresIn: 3600 },
  );
}
