// GET /public/stats: real counts only, read through the status index (no table scan).
import { createDb } from './lib/db.mjs';
const db = createDb();
const STATUSES = ['SUBMITTED', 'ACCEPTED', 'ALLOCATED', 'PICKED_UP', 'DELIVERED', 'CONFIRMED'];

export const handler = async () => {
  const lists = await Promise.all(STATUSES.map((s) => db.listByStatus(s)));
  const all = lists.flat();
  const items = (l) => l.reduce((sum, d) => sum + (d.items || []).reduce((s, i) => s + Number(i.qty || 0), 0), 0);
  const shelters = (await db.listGsi('GSI1', 'TYPE#SHELTER')).filter((s) => s.verified).length;
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isDemo: false, items: [
      { label: 'Items donated', value: items(all).toLocaleString() },
      { label: 'Verified shelters', value: String(shelters) },
      { label: 'Deliveries confirmed', value: String(lists[5].length) },
      { label: 'Items delivered', value: items(lists[5]).toLocaleString() },
    ] }),
  };
};
