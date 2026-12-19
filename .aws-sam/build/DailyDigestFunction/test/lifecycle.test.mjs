import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../lib/router.mjs';
import { createMemDb } from '../lib/memdb.mjs';

const call = (router, who, method, path, body) => router({
  requestContext: { http: { method, path }, authorizer: { jwt: { claims: { sub: who.sub, name: who.sub, 'cognito:groups': who.groups } } } },
  body: body ? JSON.stringify(body) : undefined,
}).then((r) => ({ status: r.statusCode, ...JSON.parse(r.body) }));

const donor = { sub: 'd1', groups: ['DONOR'] }, ngo = { sub: 'n1', groups: '[NGO]' };
const v1 = { sub: 'v1', groups: ['VOLUNTEER'] }, v2 = { sub: 'v2', groups: ['VOLUNTEER'] };
const shelter = { sub: 's1', groups: ['SHELTER'] }, shelter2 = { sub: 's2', groups: ['SHELTER'] };
const form = { items: [{ category: 'Blankets', qty: 50 }], address: '12 MG Road, Pune' };

function setup() {
  const db = createMemDb(); db.seedShelter({ id: 's1', name: 'Shelter A', area: 'Pune', verified: true }); db.seedShelter({ id: 'sx', name: 'Unverified', verified: false });
  const prof = (id, role, verified) => db.putNew({ PK: `USER#${id}`, SK: 'PROFILE', id, role, verified, active: true });
  prof('n1', 'NGO', true); prof('s1', 'SHELTER', true); prof('s2', 'SHELTER', true); prof('n2', 'NGO', false);
  return { db, r: createRouter({ db }) };
}
async function toAllocated(r) {
  const { donation } = await call(r, donor, 'POST', '/donations', form);
  await call(r, ngo, 'PATCH', `/donations/${donation.id}/review`, { action: 'ACCEPT' });
  await call(r, ngo, 'PATCH', `/donations/${donation.id}/allocate`, { shelterId: 's1' });
  return donation.id;
}

test('full lifecycle updates inventory at every step', async () => {
  const { db, r } = setup(); const id = await toAllocated(r);
  assert.deepEqual((await db.getStock()).Blankets, { available: 0, allocated: 50, inTransit: 0, delivered: 0 });
  assert.equal((await call(r, v1, 'PATCH', `/donations/${id}/claim`)).status, 200);
  assert.equal((await db.getStock()).Blankets.inTransit, 50);
  assert.equal((await call(r, v1, 'PATCH', `/donations/${id}/deliver`)).status, 200);
  const done = await call(r, shelter, 'PATCH', `/donations/${id}/confirm`);
  assert.equal(done.donation.status, 'CONFIRMED');
  assert.deepEqual((await db.getStock()).Blankets, { available: 0, allocated: 0, inTransit: 0, delivered: 50 });
  assert.equal(done.donation.history.length, 6);
});

test('two volunteers claiming at once: exactly one wins', async () => {
  const { r } = setup(); const id = await toAllocated(r);
  const res = await Promise.all([call(r, v1, 'PATCH', `/donations/${id}/claim`), call(r, v2, 'PATCH', `/donations/${id}/claim`)]);
  assert.deepEqual(res.map((x) => x.status).sort(), [200, 409]);
});

test('roles are enforced on the server', async () => {
  const { r } = setup();
  const { donation } = await call(r, donor, 'POST', '/donations', form);
  assert.equal((await call(r, donor, 'PATCH', `/donations/${donation.id}/review`, { action: 'ACCEPT' })).status, 403);
  assert.equal((await call(r, ngo, 'POST', '/donations', form)).status, 403);
  assert.equal((await call(r, v1, 'GET', '/inventory')).status, 403);
});

test('wrong order, unverified shelter, wrong volunteer, wrong shelter are rejected', async () => {
  const { r } = setup(); const { donation } = await call(r, donor, 'POST', '/donations', form); const id = donation.id;
  assert.equal((await call(r, ngo, 'PATCH', `/donations/${id}/allocate`, { shelterId: 's1' })).status, 409); // not accepted yet
  await call(r, ngo, 'PATCH', `/donations/${id}/review`, { action: 'ACCEPT' });
  assert.equal((await call(r, ngo, 'PATCH', `/donations/${id}/allocate`, { shelterId: 'sx' })).status, 400);
  await call(r, ngo, 'PATCH', `/donations/${id}/allocate`, { shelterId: 's1' });
  await call(r, v1, 'PATCH', `/donations/${id}/claim`);
  assert.equal((await call(r, v2, 'PATCH', `/donations/${id}/deliver`)).status, 409);
  await call(r, v1, 'PATCH', `/donations/${id}/deliver`);
  assert.equal((await call(r, shelter2, 'PATCH', `/donations/${id}/confirm`)).status, 409);
});

test('donors only see their own donations; bad input rejected', async () => {
  const { r } = setup();
  await call(r, donor, 'POST', '/donations', form); await call(r, { sub: 'd2', groups: ['DONOR'] }, 'POST', '/donations', form);
  assert.equal((await call(r, donor, 'GET', '/donations')).donations.length, 1);
  assert.equal((await call(r, donor, 'POST', '/donations', { ...form, items: [{ category: 'Blankets', qty: -5 }] })).status, 400);
  assert.equal((await call(r, { sub: '', groups: [] }, 'GET', '/donations')).status, 401);
});

test('unverified NGO cannot review donations', async () => {
  const { r } = setup(); const { donation } = await call(r, donor, 'POST', '/donations', form);
  assert.equal((await call(r, { sub: 'n2', groups: ['NGO'] }, 'PATCH', `/donations/${donation.id}/review`, { action: 'ACCEPT' })).status, 403);
});
