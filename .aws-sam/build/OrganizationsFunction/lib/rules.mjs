// Pure business rules. No AWS code here, so they are easy to test.
export const CATEGORIES = ['Blankets', 'Jackets', 'Sweaters', 'Socks', 'Gloves', 'Scarves'];
const CONDITIONS = ['NEW', 'GENTLY_USED', 'WORN_BUT_USABLE'];
const HANDOFF = ['PICKUP', 'DROP_OFF'];

// Who may do what. Roles come from the Cognito token (server side), never from the request body.
export const ACTIONS = {
  review:   { role: 'NGO',       from: ['SUBMITTED'] },
  allocate: { role: 'NGO',       from: ['ACCEPTED'] },
  claim:    { role: 'VOLUNTEER', from: ['ALLOCATED'] },
  deliver:  { role: 'VOLUNTEER', from: ['PICKED_UP'] },
  confirm:  { role: 'SHELTER',   from: ['DELIVERED'] },
};
export const NEXT_STATUS = { allocate: 'ALLOCATED', claim: 'PICKED_UP', deliver: 'DELIVERED', confirm: 'CONFIRMED' };

// Inventory change for each new status, per category quantity q.
export const STOCK_DELTA = {
  ACCEPTED:  (q) => ({ available: +q }),
  ALLOCATED: (q) => ({ available: -q, allocated: +q }),
  PICKED_UP: (q) => ({ allocated: -q, inTransit: +q }),
  CONFIRMED: (q) => ({ inTransit: -q, delivered: +q }),
};

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function validateDonation(b) {
  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 6) throw new HttpError(400, 'Add at least one item.');
  const seen = new Set();
  const items = b.items.map((i) => {
    const qty = Number(i.qty);
    if (!CATEGORIES.includes(i.category) || seen.has(i.category)) throw new HttpError(400, 'Invalid or repeated item category.');
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000) throw new HttpError(400, 'Quantity must be a whole number from 1 to 10000.');
    seen.add(i.category);
    return { category: i.category, qty };
  });
  const text = (v, max) => String(v ?? '').trim().slice(0, max);
  const address = text(b.address, 300);
  if (address.length < 5) throw new HttpError(400, 'Enter a pickup or drop-off address.');
  const num = (v, lo, hi) => (v == null || v === '' ? null : (Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi ? Number(v) : NaN));
  const lat = num(b.lat, -90, 90), lng = num(b.lng, -180, 180);
  if (Number.isNaN(lat) || Number.isNaN(lng)) throw new HttpError(400, 'Invalid location.');
  return {
    items,
    condition: CONDITIONS.includes(b.condition) ? b.condition : 'GENTLY_USED',
    handoff: HANDOFF.includes(b.handoff) ? b.handoff : 'PICKUP',
    address, pincode: text(b.pincode, 10), pickupWindow: text(b.pickupWindow, 100),
    notes: text(b.notes, 500), lat, lng,
    photoKey: /^donations\/[\w-]+\/[\w-]+\.jpg$/.test(b.photoKey || '') ? b.photoKey : '',
    preferredShelterId: text(b.preferredShelterId, 80), campaignId: text(b.campaignId, 80),
  };
}

// Sum quantities per category for a donation.
export const totalsByCategory = (items) => Object.fromEntries(items.map((i) => [i.category, i.qty]));
