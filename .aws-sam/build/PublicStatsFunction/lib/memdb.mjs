// In-memory database with the same interface as db.mjs. Used ONLY by tests.
import { HttpError, STOCK_DELTA, totalsByCategory } from './rules.mjs';

export function createMemDb() {
  const generic = new Map(); const donations = new Map(); const stock = new Map(); const moves = []; const shelters = new Map();
  const clone = (x) => structuredClone(x);
  return {
    seedShelter(s) { shelters.set(s.id, s); generic.set(`SHELTER#${s.id}|PROFILE`, { PK: `SHELTER#${s.id}`, SK: 'PROFILE', ...s }); },
    async getItem(PK, SK) { const x = generic.get(`${PK}|${SK}`); return x ? clone(x) : null; },
    async putNew(item) { const k = `${item.PK}|${item.SK}`; if (generic.has(k)) return false; generic.set(k, clone(item)); return true; },
    async updateItem(PK, SK, set, cond = {}) {
      const x = generic.get(`${PK}|${SK}`);
      if (!x || Object.entries(cond).some(([k, v]) => x[k] !== v)) throw new HttpError(409, 'Not found or changed by someone else.');
      Object.assign(x, set); return clone(x);
    },
    async addToItem(PK, SK, field, n) { const x = generic.get(`${PK}|${SK}`); if (!x) throw new HttpError(409, 'Not found'); x[field] = (x[field] || 0) + n; },
    async listGsi(index, pk) { return [...generic.values()].filter((x) => x[`${index}PK`] === pk).map(clone); },
    async getShelter(id) { const x = generic.get(`SHELTER#${id}|PROFILE`); return x ? clone(x) : null; },
    async createDonation(d) { if (donations.has(d.id)) throw new HttpError(409, 'Duplicate id'); donations.set(d.id, clone(d)); return d; },
    async getDonation(id) { const d = donations.get(id); return d ? clone(d) : null; },
    async listByStatus(status) { return [...donations.values()].filter((d) => d.status === status).map(clone); },
    async listByDonor(id) { return [...donations.values()].filter((d) => d.donorId === id).map(clone); },
    async getStock() { return Object.fromEntries([...stock].map(([k, v]) => [k, { ...v }])); },
    // Same all-or-nothing rule as the DynamoDB transaction.
    async applyTransition({ id, from, to, set = {}, requireAbsent, requireEqual = {}, historyEntry }) {
      const d = donations.get(id);
      const conflict = new HttpError(409, 'This donation was just changed by someone else, or stock is not enough.');
      if (!d || !from.includes(d.status)) throw conflict;
      if (requireAbsent && d[requireAbsent]) throw conflict;
      for (const [k, v] of Object.entries(requireEqual)) if (d[k] !== v) throw conflict;
      const fn = STOCK_DELTA[to];
      const changes = fn ? Object.entries(totalsByCategory(d.items)).map(([cat, q]) => [cat, fn(q)]) : [];
      for (const [cat, delta] of changes) {
        const cur = stock.get(cat) || { available: 0, allocated: 0, inTransit: 0, delivered: 0 };
        for (const [f, n] of Object.entries(delta)) if (cur[f] + n < 0) throw conflict;
      }
      for (const [cat, delta] of changes) {
        const cur = stock.get(cat) || { available: 0, allocated: 0, inTransit: 0, delivered: 0 };
        for (const [f, n] of Object.entries(delta)) cur[f] += n;
        stock.set(cat, cur); moves.push({ cat, donationId: id, delta });
      }
      Object.assign(d, set, { status: to, updatedAt: historyEntry.at });
      d.history.push(historyEntry);
      return clone(d);
    },
    moves: () => moves,
  };
}
