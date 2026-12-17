import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import { env } from "../../../config/env.js";

const bucketName = env.AWS_S3_BUCKET_NAME;
const region = env.AWS_S3_REGION;
const accessKeyId = env.AWS_ACCESS_KEY_ID;
const secretAccessKey = env.AWS_SECRET_ACCESS_KEY;

// 2. Create the S3 Client
const s3Client = new S3Client({
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

// 3. Create a unique file name
const randomImageName = (bytes = 16) =>
  crypto.randomBytes(bytes).toString("hex");

export const uploadFileToS3 = async (file) => {
  const imageName = randomImageName();
  const key = `images/${imageName}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  try {
    await s3Client.send(command);
    return imageName;
  } catch (error) {
    throw error;
  }
};

const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME || "dwgdzluej";

export const getSignedUrlForKey = async (key) => {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  return `https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/images/${key}`;
};
