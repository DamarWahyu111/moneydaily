import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { uid } from "./ids";

const BUCKET = "uploads";

function s3Client() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
  });
}

export function objectStorageEnabled() {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_REGION &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY,
  );
}

export async function uploadReceiptImage(
  userId: string,
  imageInput: string,
): Promise<string> {
  if (!imageInput.startsWith("data:image/")) return imageInput;
  const client = s3Client();
  if (!client) return imageInput;

  const match = imageInput.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return imageInput;
  const [, contentType, b64] = match;
  const ext = contentType === "image/png" ? "png" : "jpg";
  const key = `receipts/${userId}/${uid()}.${ext}`;
  const body = Buffer.from(b64, "base64");

  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return `/api/receipts/${userId}/${key.split("/").pop()}`;
}

export async function getReceiptImage(userId: string, filename: string) {
  const client = s3Client();
  if (!client) return null;
  const key = `receipts/${userId}/${filename}`;
  const res = await client.send(
    new GetObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
  if (!res.Body) return null;
  const bytes = await res.Body.transformToByteArray();
  return {
    bytes,
    contentType: res.ContentType || "image/jpeg",
  };
}
