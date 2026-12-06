import { put, get, del, type PutBlobResult } from '@vercel/blob';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

let r2ClientInstance: S3Client | null = null;

function getR2Config() {
  const endpoint =
    process.env.R2_ENDPOINT?.trim() ||
    (process.env.R2_ACCOUNT_ID?.trim()
      ? `https://${process.env.R2_ACCOUNT_ID.trim()}.r2.cloudflarestorage.com`
      : '');
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || '';

  return { endpoint, accessKeyId, secretAccessKey, bucketName };
}

export function isR2Configured(): boolean {
  const { endpoint, accessKeyId, secretAccessKey, bucketName } = getR2Config();
  return Boolean(endpoint && accessKeyId && secretAccessKey && bucketName);
}

function getR2Client(): { client: S3Client; bucketName: string } {
  const { endpoint, accessKeyId, secretAccessKey, bucketName } = getR2Config();
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucketName) {
    throw new Error('Cloudflare R2 is not configured.');
  }
  if (!r2ClientInstance) {
    r2ClientInstance = new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return { client: r2ClientInstance, bucketName };
}

async function toUploadBuffer(
  body: Blob | File | Buffer | ArrayBuffer | ReadableStream | string
): Promise<Buffer | string> {
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    return body;
  }
  if (body instanceof ArrayBuffer) {
    return Buffer.from(body);
  }
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return Buffer.from(await body.arrayBuffer());
  }
  if (body && typeof (body as ReadableStream).getReader === 'function') {
    const reader = (body as ReadableStream<Uint8Array>).getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return Buffer.concat(chunks);
  }
  throw new Error('Unsupported upload body type.');
}

export async function createR2PresignedUploadUrl(
  pathname: string,
  contentType: string
): Promise<{ uploadUrl: string; fileUrl: string; key: string }> {
  const { client, bucketName } = getR2Client();
  const key = pathname.replace(/^\/+/, '');
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: contentType || 'application/octet-stream',
  });
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 3600 });
  return { uploadUrl, fileUrl: `r2://${key}`, key };
}

/**
 * Returns the active Vercel Blob Read/Write token.
 * Prefers PRIVATE_BLOB_READ_WRITE_TOKEN, then falls back to standard BLOB_READ_WRITE_TOKEN.
 */
export function getPrivateBlobToken(): string | undefined {
  return process.env.PRIVATE_BLOB_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
}

/**
 * Upload a file/buffer to Private Storage (prefers Cloudflare R2 when configured, falls back to Vercel Blob).
 */
export async function uploadPrivateBlob(
  pathname: string,
  body: Blob | File | Buffer | ArrayBuffer | ReadableStream | string,
  options?: {
    contentType?: string;
    addRandomSuffix?: boolean;
    multipart?: boolean;
  }
): Promise<PutBlobResult> {
  if (isR2Configured()) {
    const { client, bucketName } = getR2Client();
    const key = pathname.replace(/^\/+/, '');
    const contentType =
      options?.contentType ||
      (typeof Blob !== 'undefined' && body instanceof Blob && body.type
        ? body.type
        : 'application/octet-stream');
    const uploadBody = await toUploadBuffer(body);

    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: uploadBody,
        ContentType: contentType,
      })
    );

    const fileUrl = `r2://${key}`;
    const fileName = key.split('/').pop() || 'file';
    return {
      url: fileUrl,
      downloadUrl: fileUrl,
      pathname: key,
      contentType,
      contentDisposition: `inline; filename="${fileName}"`,
    } as PutBlobResult;
  }

  const token = getPrivateBlobToken();
  return await put(pathname, body, {
    access: 'private',
    token,
    ...options,
  });
}

/**
 * Safely delete a file from Cloudflare R2 or Vercel Blob storage.
 */
export async function deleteBlobFile(filePath: string): Promise<void> {
  if (filePath.startsWith('r2://')) {
    if (!isR2Configured()) return;
    try {
      const { client, bucketName } = getR2Client();
      const key = filePath.slice('r2://'.length);
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucketName,
          Key: key,
        })
      );
    } catch (err) {
      console.warn('Failed to delete R2 file:', filePath, err);
    }
    return;
  }

  const token = getPrivateBlobToken();
  try {
    await del(filePath, token ? { token } : undefined);
  } catch (err) {
    try {
      await del(filePath);
    } catch (err2) {
      console.warn('Failed to delete blob file:', filePath, err2);
    }
  }
}

export type BlobContentResult = {
  stream?: ReadableStream<Uint8Array>;
  buffer?: ArrayBuffer;
  contentType: string;
  contentLength?: string;
};

/**
 * Dual-support helper: Fetches content from Cloudflare R2 (`r2://`), Private Vercel Blob, or Public HTTP fallback.
 * Returns either a ReadableStream (for zero-RAM private streaming) or ArrayBuffer.
 */
export async function fetchBlobContent(filePath: string): Promise<BlobContentResult> {
  if (filePath.startsWith('r2://')) {
    const { client, bucketName } = getR2Client();
    const key = filePath.slice('r2://'.length);
    const res = await client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
    if (!res.Body) {
      throw new Error(`Empty response body from R2 for key: ${key}`);
    }
    return {
      stream: res.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: res.ContentType || 'application/octet-stream',
      contentLength: res.ContentLength !== undefined ? res.ContentLength.toString() : undefined,
    };
  }

  const token = getPrivateBlobToken();

  // Try private store retrieval first if it's a Vercel Blob URL or path
  if (filePath.includes('blob.vercel-storage.com') || (!filePath.startsWith('http://') && !filePath.startsWith('https://'))) {
    try {
      const result = await get(filePath, {
        access: 'private',
        token,
      });

      if (result && result.statusCode === 200 && result.stream) {
        return {
          stream: result.stream,
          contentType: result.blob.contentType || 'application/octet-stream',
          contentLength: result.blob.size ? result.blob.size.toString() : undefined,
        };
      }
    } catch {
      // Fall through to public HTTP fetch fallback
    }
  }

  // Fallback for public blob URLs or external HTTP links
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    const res = await fetch(filePath);
    if (!res.ok) {
      throw new Error(`Failed to fetch file from storage: ${res.status} ${res.statusText}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    return {
      buffer: arrayBuffer,
      contentType: res.headers.get('content-type') || 'application/octet-stream',
      contentLength: res.headers.get('content-length') || arrayBuffer.byteLength.toString(),
    };
  }

  throw new Error(`Invalid file path: ${filePath}`);
}
