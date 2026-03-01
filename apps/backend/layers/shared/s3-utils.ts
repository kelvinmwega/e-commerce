import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand
} from '@aws-sdk/client-s3';
import { logger } from './logger.js';
import sharp from 'sharp';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1'
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'car-parts-bucket';
const CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN || '';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export interface UploadResult {
  key: string;
  url: string;
  bucket: string;
}

export async function uploadToS3(
  buffer: Buffer,
  key: string,
  contentType: string = 'image/jpeg'
): Promise<UploadResult> {
  try {
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ServerSideEncryption: 'AES256'
    });

    await s3Client.send(command);

    // Prefer CloudFront URL (public via OAC), fall back to direct S3 URL
    const url = CLOUDFRONT_DOMAIN
      ? `https://${CLOUDFRONT_DOMAIN}/${key}`
      : `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    logger.info({ key, url }, 'File uploaded to S3');

    return {
      key,
      url,
      bucket: BUCKET_NAME
    };
  } catch (error) {
    logger.error({ error, key }, 'S3 upload failed');
    throw new Error('File upload failed');
  }
}

export async function processAndUploadImage(
  base64Data: string,
  filename: string
): Promise<UploadResult> {
  try {
    // Remove data URI prefix if present
    const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Image, 'base64');

    if (buffer.length > MAX_IMAGE_SIZE) {
      throw new Error('Image size exceeds 5MB limit');
    }

    // Process image with sharp
    const processedBuffer = await sharp(buffer)
      .resize(1200, 1200, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    const key = `products/${Date.now()}-${filename}.jpg`;
    return await uploadToS3(processedBuffer, key, 'image/jpeg');
  } catch (error) {
    logger.error({ error, filename }, 'Image processing failed');
    throw new Error('Image processing failed');
  }
}

export async function getFromS3(key: string): Promise<Buffer> {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key
    });

    const response = await s3Client.send(command);
    const chunks: Uint8Array[] = [];

    if (response.Body) {
      const stream = response.Body as NodeJS.ReadableStream;
      for await (const chunk of stream) {
        chunks.push(chunk as Uint8Array);
      }
    }

    return Buffer.concat(chunks);
  } catch (error) {
    logger.error({ error, key }, 'S3 retrieval failed');
    throw new Error('File retrieval failed');
  }
}

export async function deleteFromS3(key: string): Promise<void> {
  try {
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key
    });

    await s3Client.send(command);
    logger.info({ key }, 'File deleted from S3');
  } catch (error) {
    logger.error({ error, key }, 'S3 deletion failed');
    throw new Error('File deletion failed');
  }
}
