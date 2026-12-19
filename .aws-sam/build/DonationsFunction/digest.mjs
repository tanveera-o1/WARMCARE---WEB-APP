// EventBridge (scheduled) -> SNS. Reads through indexes, never scans.
//  1) critical shelter needs still open   2) pickups waiting more than 24 hours for a volunteer
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { createDb } from './lib/db.mjs';
const sns = new SNSClient({}); const db = createDb(); const TOPIC = process.env.ALERTS_TOPIC_ARN || '';

export const handler = async () => {
  const reqs = (await db.listGsi('GSI1', 'TYPE#REQ')).filter((r) => r.status === 'OPEN' && r.urgency === 'CRITICAL');
  const dayAgo = Date.now() - 24 * 3600 * 1000;
  const waiting = (await db.listByStatus('ALLOCATED')).filter((d) => new Date(d.updatedAt).getTime() < dayAgo);
  const lines = [
    ...reqs.map((r) => `Critical need: ${r.shelterName} needs ${r.qtyNeeded - (r.qtyFulfilled || 0)} ${r.category}`),
    ...waiting.map((d) => `Pickup waiting over 24h: ${d.id} -> ${d.shelterName}`),
  ];
  if (lines.length && TOPIC) await sns.send(new PublishCommand({ TopicArn: TOPIC, Subject: `WarmCare reminders (${lines.length})`, Message: lines.join('\n') }));
  console.log(JSON.stringify({ critical: reqs.length, waitingPickups: waiting.length }));
  return { critical: reqs.length, waitingPickups: waiting.length };
};
