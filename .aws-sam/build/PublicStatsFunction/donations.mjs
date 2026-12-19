// Real AWS wiring: DynamoDB + SNS + S3 uploads.
import crypto from 'node:crypto';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { createDb } from './lib/db.mjs';
import { createRouter } from './lib/router.mjs';

const s3 = new S3Client({}); const sns = new SNSClient({});
const BUCKET = process.env.UPLOADS_BUCKET; const TOPIC = process.env.ALERTS_TOPIC_ARN;

export const handler = createRouter({
  db: createDb(),
  notify: async (Subject, Message) => { if (TOPIC) await sns.send(new PublishCommand({ TopicArn: TOPIC, Subject, Message })).catch((e) => console.error('SNS failed', e)); },
  signGet: BUCKET ? (key) => getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: 3600 }) : null,
  presign: BUCKET ? async (userId) => {
    const key = `donations/${userId}/${crypto.randomUUID()}.jpg`;
    const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({ Bucket: BUCKET, Key: key, ContentType: 'image/jpeg' }), { expiresIn: 300 });
    return { uploadUrl, key };
  } : null,
});
