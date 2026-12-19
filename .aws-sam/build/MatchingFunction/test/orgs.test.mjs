import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrgRouter } from '../lib/orgs.mjs';
import { createRouter } from '../lib/router.mjs';
import { createMemDb } from '../lib/memdb.mjs';

const mk = (r) => (who, method, path, body) => r({
  requestContext: { http: { method, path }, authorizer: { jwt: { claims: { sub: who.sub, name: who.sub, email: `${who.sub}@x.com`, 'cognito:groups': who.groups } } } },
  body: body ? JSON.stringify(body) : undefined,
}).then((x) => ({ status: x.statusCode, ...JSON.parse(x.body) }));
const admin = { sub: 'a1', groups: ['ADMIN'] }, shelter = { sub: 's1', groups: ['SHELTER'] }, ngo = { sub: 'n1', groups: ['NGO'] };
const donor = { sub: 'd1', groups: ['DONOR'] }, vol = { sub: 'v1', groups: ['VOLUNTEER'] };

test('shelter must be verified by admin before posting needs; then full flow updates requirement', async () => {
  const db = createMemDb(); const org = mk(createOrgRouter({ db })); const don = mk(createRouter({ db }));
  for (const u of [admin, shelter, ngo, donor, vol]) await org(u, 'POST', '/me');
  assert.equal((await org(shelter, 'POST', '/requirements', { category: 'Blankets', qtyNeeded: 100, urgency: 'HIGH' })).status, 403);
  assert.equal((await org(shelter, 'PATCH', '/admin/users/s1', { verified: true })).status, 403); // not admin
  assert.equal((await org(admin, 'PATCH', '/admin/users/s1', { verified: true })).status, 200);
  await org(admin, 'PATCH', '/admin/users/n1', { verified: true });
  const req = (await org(shelter, 'POST', '/requirements', { category: 'Blankets', qtyNeeded: 100, urgency: 'HIGH' })).requirement;
  assert.equal(req.qtyFulfilled, 0);
  const { donation } = await don(donor, 'POST', '/donations', { items: [{ category: 'Blankets', qty: 40 }], address: '1 Main St, Pune' });
  await don(ngo, 'PATCH', `/donations/${donation.id}/review`, { action: 'ACCEPT' });
  assert.equal((await don(ngo, 'PATCH', `/donations/${donation.id}/allocate`, { shelterId: 's1' })).status, 200);
  await don(vol, 'PATCH', `/donations/${donation.id}/claim`); await don(vol, 'PATCH', `/donations/${donation.id}/deliver`);
  await don(shelter, 'PATCH', `/donations/${donation.id}/confirm`);
  const needs = await org(donor, 'GET', '/needs');
  assert.equal(needs.requirements[0].qtyFulfilled, 40);
  assert.equal(needs.shelters.length, 1);
});

test('unverified shelters are hidden from donors; suspended users are blocked; users cannot edit others', async () => {
  const db = createMemDb(); const org = mk(createOrgRouter({ db }));
  for (const u of [admin, shelter, donor]) await org(u, 'POST', '/me');
  assert.equal((await org(donor, 'GET', '/needs')).shelters.length, 0);
  assert.equal((await org(admin, 'GET', '/needs')).shelters.length, 1);
  await org(admin, 'PATCH', '/admin/users/d1', { active: false });
  assert.equal((await org(donor, 'GET', '/needs')).status, 403);
  assert.equal((await org(admin, 'PATCH', '/admin/users/a1', { active: false })).status, 400);
  assert.equal((await org(donor, 'GET', '/admin/users')).status, 403);
});
