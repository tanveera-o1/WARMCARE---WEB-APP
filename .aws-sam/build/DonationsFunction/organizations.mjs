import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { createDb } from './lib/db.mjs';
import { createOrgRouter } from './lib/orgs.mjs';
const sns = new SNSClient({}); const TOPIC = process.env.ALERTS_TOPIC_ARN;
export const handler = createOrgRouter({
  db: createDb(),
  notify: async (Subject, Message) => { if (TOPIC) await sns.send(new PublishCommand({ TopicArn: TOPIC, Subject, Message })).catch((e) => console.error('SNS failed', e)); },
});
