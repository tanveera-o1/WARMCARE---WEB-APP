export const ITEM_CATEGORIES = ['Blankets', 'Jackets', 'Sweaters', 'Socks', 'Gloves', 'Scarves'];
export const MAX_DONATION_DISTANCE_KM = 50;

export const ITEM_CONDITIONS = [
  { value: 'NEW', label: 'New / Unused' },
  { value: 'GENTLY_USED', label: 'Gently used (clean & intact)' },
];

export const URGENCY_META = {
  CRITICAL: { label: 'Critical', tone: 'ember', weight: 3 },
  HIGH: { label: 'High', tone: 'frost', weight: 2 },
  MEDIUM: { label: 'Medium', tone: 'neutral', weight: 1 },
};

export const DONATION_STEPS = [
  { key: 'SUBMITTED', label: 'Submitted by donor' },
  { key: 'ACCEPTED', label: 'Accepted by NGO' },
  { key: 'ALLOCATED', label: 'Allocated to shelter' },
  { key: 'PICKED_UP', label: 'Picked up by volunteer' },
  { key: 'CONFIRMED', label: 'Delivered and confirmed' },
];

export const STATUS_META = {
  SUBMITTED: { label: 'Awaiting NGO review', tone: 'frost', step: 1 },
  ACCEPTED: { label: 'Accepted by NGO', tone: 'teal', step: 2 },
  ALLOCATED: { label: 'Allocated · awaiting pickup', tone: 'frost', step: 3 },
  PICKED_UP: { label: 'Picked up · in transit', tone: 'ember', step: 4 },
  DELIVERED: { label: 'Delivered · awaiting confirmation', tone: 'ember', step: 4 },
  CONFIRMED: { label: 'Delivered & confirmed', tone: 'teal', step: 5 },
  DECLINED: { label: 'Declined', tone: 'neutral', step: 0 },
};

export function totalItemsCount(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
}

export function formatItemsSummary(items = []) {
  return items.map((i) => `${i.qty} ${i.category.toLowerCase()}`).join(', ');
}

/** Approximate great-circle distance in km between two { lat, lng } points. */
export function distanceKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return 4.5;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 10) / 10;
}

/** Find the closest verified shelter or NGO to a given { lat, lng } coordinate. */
export function findNearestPartner(origin, shelters = [], ngos = []) {
  if (!origin || origin.lat == null || origin.lng == null) return null;
  const candidates = [
    ...shelters.map((s) => ({ ...s, kind: 'Shelter', km: distanceKm(origin, s) })),
    ...ngos.map((n) => ({ ...n, kind: 'NGO', km: distanceKm(origin, n) })),
  ].sort((a, b) => a.km - b.km);
  return candidates[0] || null;
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
