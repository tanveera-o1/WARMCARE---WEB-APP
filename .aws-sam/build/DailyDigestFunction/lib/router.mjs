// The API logic. It receives its database as an argument, so tests can use a fake one.
import { ACTIONS, NEXT_STATUS, HttpError, validateDonation } from './rules.mjs';

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const ALL_STATUSES = ['SUBMITTED', 'ACCEPTED', 'DECLINED', 'ALLOCATED', 'PICKED_UP', 'DELIVERED', 'CONFIRMED'];
const byNewest = (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '');

// API Gateway can send group claims as an array OR as a string like "[NGO]".
function readGroups(raw) {
  if (Array.isArray(raw)) return raw;
  return String(raw || '').replace(/[\[\]"]/g, '').split(/[\s,]+/).filter(Boolean);
}

// Add signed, short-lived photo links so private S3 photos can be shown.
async function withPhotos(list, signGet) {
  if (!signGet) return list;
  return Promise.all(list.map(async (d) => ({ ...d,
    ...(d.photoKey ? { photoUrl: await signGet(d.photoKey) } : {}),
    ...(d.deliveryProofKey ? { deliveryProofUrl: await signGet(d.deliveryProofKey) } : {}) })));
}

// When a shelter confirms receipt, raise "qtyFulfilled" on its matching open requirements.
async function fulfillRequirements(db, shelterId, items) {
  const reqs = await db.listGsi('GSI2', `SHELTER#${shelterId}`);
  for (const part of items) {
    const r = reqs.find((x) => x.PK.startsWith('REQ#') && x.category === part.category && x.status === 'OPEN');
    if (!r) continue;
    const fulfilled = Math.min(r.qtyNeeded, (r.qtyFulfilled || 0) + part.qty);
    await db.updateItem(r.PK, r.SK, { qtyFulfilled: fulfilled, status: fulfilled >= r.qtyNeeded ? 'FULFILLED' : 'OPEN' }, { qtyFulfilled: r.qtyFulfilled || 0 })
      .catch((e) => console.error('Requirement update skipped', e.message)); // best effort
  }
}

export function createRouter({ db, notify = async () => {}, presign = null, signGet = null }) {
  return async (event) => {
    try {
      const claims = event.requestContext?.authorizer?.jwt?.claims || {};
      const user = { id: claims.sub, name: claims.name || claims.email || 'WarmCare user', groups: readGroups(claims['cognito:groups']) };
      if (!user.id) throw new HttpError(401, 'Please log in.');
      const need = (...roles) => { if (!roles.some((r) => user.groups.includes(r))) throw new HttpError(403, 'Your role cannot do this.'); };
      const profile = await db.getItem(`USER#${user.id}`, 'PROFILE');
      if (profile && profile.active === false) throw new HttpError(403, 'This account is suspended.');
      const method = event.requestContext.http.method;
      const path = event.requestContext.http.path.replace(/\/+$/, '');
      const body = event.body ? JSON.parse(event.body) : {};

      if (method === 'POST' && path.endsWith('/uploads/presign')) {
        need('DONOR', 'VOLUNTEER');
        if (!presign) throw new HttpError(503, 'Uploads are not configured.');
        return json(200, await presign(user.id));
      }

      if (method === 'GET' && path.endsWith('/inventory')) {
        need('NGO', 'ADMIN');
        return json(200, { stock: await db.getStock() });
      }

      if (method === 'GET' && path.endsWith('/donations')) {
        let list = [];
        if (user.groups.includes('DONOR')) list = await db.listByDonor(user.id);
        else if (user.groups.includes('NGO') || user.groups.includes('ADMIN')) list = (await Promise.all(ALL_STATUSES.map((s) => db.listByStatus(s)))).flat();
        else if (user.groups.includes('VOLUNTEER')) {
          const open = await db.listByStatus('ALLOCATED');
          const mine = (await Promise.all(['PICKED_UP', 'DELIVERED', 'CONFIRMED'].map((s) => db.listByStatus(s)))).flat().filter((d) => d.volunteerId === user.id);
          list = [...open, ...mine];
        } else if (user.groups.includes('SHELTER')) {
          list = (await Promise.all(['ALLOCATED', 'PICKED_UP', 'DELIVERED', 'CONFIRMED'].map((s) => db.listByStatus(s)))).flat().filter((d) => d.shelterId === user.id);
        } else throw new HttpError(403, 'Your role cannot do this.');
        return json(200, { donations: await withPhotos(list.sort(byNewest), signGet) });
      }

      if (method === 'POST' && path.endsWith('/donations')) {
        need('DONOR');
        const v = validateDonation(body);
        if (v.photoKey && !v.photoKey.startsWith(`donations/${user.id}/`)) throw new HttpError(400, 'Invalid photo.');
        const now = new Date().toISOString();
        const id = `WC-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 36 ** 2).toString(36).toUpperCase()}`;
        const donation = { ...v, id, donorId: user.id, donorName: user.name, status: 'SUBMITTED', createdAt: now, updatedAt: now,
          history: [{ status: 'SUBMITTED', at: now, by: user.name, note: 'Donation submitted' }] };
        await db.createDonation(donation);
        if (donation.campaignId) await db.addToItem(`CAMPAIGN#${donation.campaignId}`, 'META', 'collectedItems', donation.items.reduce((n, i) => n + i.qty, 0)).catch(() => {});
        await notify('WarmCare: new donation', `${user.name} submitted donation ${id}.`);
        return json(201, { donation });
      }

      const m = path.match(/\/donations\/([^/]+)\/(review|allocate|claim|deliver|confirm)$/);
      if (method === 'PATCH' && m) {
        const [, id, action] = m; const rule = ACTIONS[action];
        need(rule.role);
        // NGOs and shelters can act only after an admin has verified them.
        if (rule.role === 'NGO' || rule.role === 'SHELTER') {
          if (!profile || profile.verified !== true) throw new HttpError(403, 'Your organisation is not verified yet.');
        }
        const d = await db.getDonation(id);
        if (!d) throw new HttpError(404, 'Donation not found.');
        const at = new Date().toISOString();
        let to = NEXT_STATUS[action]; let set = {}; let requireAbsent; let requireEqual = {}; let note = String(body.note || '').slice(0, 300);

        if (action === 'review') {
          to = body.action === 'ACCEPT' ? 'ACCEPTED' : body.action === 'DECLINE' ? 'DECLINED' : null;
          if (!to) throw new HttpError(400, 'Action must be ACCEPT or DECLINE.');
          set = { ngoId: user.id, ngoName: user.name }; note ||= to === 'ACCEPTED' ? 'Verified and accepted into NGO stock' : 'Declined during review';
        } else if (action === 'allocate') {
          const s = await db.getShelter(String(body.shelterId || ''));
          if (!s || s.verified !== true) throw new HttpError(400, 'Choose a verified shelter.');
          set = { shelterId: s.id, shelterName: s.name, shelterArea: s.area || '', ngoId: user.id, ngoName: user.name }; note ||= `Allocated to ${s.name}`;
        } else if (action === 'claim') {
          set = { volunteerId: user.id, volunteerName: user.name }; requireAbsent = 'volunteerId'; note ||= 'Picked up by volunteer';
        } else if (action === 'deliver') {
          requireEqual = { volunteerId: user.id };
          if (body.proofKey && String(body.proofKey).startsWith(`donations/${user.id}/`)) set = { deliveryProofKey: String(body.proofKey).slice(0, 200) };
          note ||= 'Delivered to shelter';
        } else if (action === 'confirm') {
          requireEqual = { shelterId: user.id }; note ||= 'Receipt confirmed by shelter';
        }
        const updated = await db.applyTransition({ id, from: rule.from, to, set, requireAbsent, requireEqual, items: d.items,
          historyEntry: { status: to, at, by: user.name, note } });
        if (action === 'confirm') await fulfillRequirements(db, updated.shelterId, updated.items);
        await notify(`WarmCare: ${to}`, `Donation ${id} is now ${to}.`);
        return json(200, { donation: updated });
      }
      throw new HttpError(404, 'Route not found.');
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message });
      console.error('Unhandled error', e); // goes to CloudWatch Logs
      return json(500, { error: 'Something went wrong. Please try again.' });
    }
  };
}
