// End-to-end check of the real frontend store talking to the real backend code (in-memory DB, local HTTP server).
// Run:  node scripts/e2e-wiring.mjs
import http from 'node:http';
import { build } from 'esbuild';
import { createRouter } from '../lambda/api/lib/router.mjs';
import { createOrgRouter } from '../lambda/api/lib/orgs.mjs';
import { createMemDb } from '../lambda/api/lib/memdb.mjs';

const PORT = 8799; const db = createMemDb();
const don = createRouter({ db }); const org = createOrgRouter({ db });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const who = JSON.parse(req.headers['x-test-user'] || '{}');
  const path = new URL(req.url, 'http://x').pathname;
  const event = { requestContext: { http: { method: req.method, path }, authorizer: { jwt: { claims: { sub: who.id, name: who.name, email: `${who.id}@t.com`, 'cognito:groups': [who.role] } } } }, body: body || undefined };
  const handler = /^\/(donations|uploads|inventory)/.test(path) ? don : org;
  const out = await handler(event);
  res.writeHead(out.statusCode, { 'Content-Type': 'application/json', ...out.headers }); res.end(out.body);
}).listen(PORT);

// Bundle the real store.js for Node.
await build({ entryPoints: ['scripts/e2e-entry.js'], bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/store.bundle.mjs', banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
  define: { 'import.meta.env.VITE_API_URL': `"http://127.0.0.1:${PORT}"`, 'import.meta.env.VITE_COGNITO_USER_POOL_ID': '""', 'import.meta.env.VITE_COGNITO_CLIENT_ID': '""',
    'import.meta.env.VITE_AWS_LOCATION_MAP_NAME': '""', 'import.meta.env.VITE_AWS_LOCATION_REGION': '"x"', 'import.meta.env.VITE_AWS_LOCATION_API_KEY': '""' }, logLevel: 'error' });

let mem = {}; const errors = [];
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
globalThis.window = globalThis; globalThis.addEventListener = (t, f) => { if (t === 'warmcare:api-error') errors.push = errors.push; globalThis.__l = globalThis.__l || {}; (globalThis.__l[t] ||= []).push(f); };
globalThis.removeEventListener = () => {};
globalThis.dispatchEvent = (e) => { (globalThis.__l?.[e.type] || []).forEach((f) => f(e)); return true; };
addEventListener('warmcare:api-error', (e) => errors.push(e.detail));

const S = await import('/tmp/store.bundle.mjs');
const users = { admin: { id: 'a1', name: 'Admin', role: 'ADMIN' }, ngo: { id: 'n1', name: 'WinterAid', role: 'NGO' }, shelter: { id: 's1', name: 'Shelter A', role: 'SHELTER' },
  donor: { id: 'd1', name: 'Dana Donor', role: 'DONOR' }, vol: { id: 'v1', name: 'Vik', role: 'VOLUNTEER' }, vol2: { id: 'v2', name: 'Vee', role: 'VOLUNTEER' } };
const as = async (key) => { S.api.defaults.headers.common['x-test-user'] = JSON.stringify(users[key]); mem = {}; await S.hydrateFromApi(); }; // new "browser" per user
const settle = async () => { await sleep(250); await S.hydrateFromApi(); };
let pass = 0; const check = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) process.exitCode = 1; else pass++; };

for (const k of Object.keys(users)) await as(k);                       // everyone logs in once (profiles created)
await as('admin'); S.verifyOrganization('s1', true); S.verifyOrganization('n1', true); await settle();
check('admin verified shelter + NGO', S.listAllUsers().filter((u) => u.verified).length >= 4);

await as('shelter'); S.updateOrgProfile(users.shelter, { area: 'Koramangala', address: '1 Test Rd', phone: '1', lat: 12.93, lng: 77.62 }); await settle();
S.createRequirement(users.shelter, { category: 'Blankets', qtyNeeded: 100, urgency: 'CRITICAL', notes: '' }); await settle();
check('shelter requirement stored in AWS and reloaded', S.listShelterRequirements('s1').length === 1);

await as('donor');
S.createDonation(users.donor, { items: [{ category: 'Blankets', qty: 50 }], address: '5 Main Road, Bengaluru', pickupWindow: 'Evening', lat: 12.94, lng: 77.61, handoff: 'PICKUP' }); await settle();
const donId = S.listDonorDonations('d1')[0]?.id;
check('donor donation exists with server-made id', donId && donId.startsWith('WC-') && S.listDonorDonations('d1').length === 1);

await as('ngo');
check('NGO sees the donation', S.listAllDonations().length === 1);
S.reviewDonation(users.ngo, donId, 'ACCEPT'); await settle();
check('matching engine suggests the shelter', S.getSmartMatches()[0]?.candidates[0]?.shelter.id === 's1');
S.allocateDonation(users.ngo, donId, 's1'); await settle();

await as('vol2'); const staleScreen = mem;                         // volunteer 2 has the pickup on screen, but has not refreshed
await as('vol'); check('volunteer sees available pickup', S.listAvailablePickups().length === 1);
S.claimPickup(users.vol, donId); await settle();
S.api.defaults.headers.common['x-test-user'] = JSON.stringify(users.vol2); mem = staleScreen;   // volunteer 2 clicks Claim on the stale screen
S.claimPickup(users.vol2, donId); await settle();
check('second volunteer claim rejected by AWS (error shown)', errors.length > 0);
await as('vol'); check('first volunteer owns the task', S.listVolunteerTasks('v1').length === 1);
S.markVolunteerDelivered(users.vol, donId, '', 'left at gate'); await settle();

await as('shelter'); S.confirmDelivery(users.shelter, donId, 'received'); await settle();
check('shelter requirement progress updated by server', S.listShelterRequirements('s1')[0].qtyFulfilled === 50);

await as('donor');
check('donor sees CONFIRMED + gets notification', S.listDonorDonations('d1')[0].status === 'CONFIRMED' && S.listNotifications(users.donor).some((n) => /confirmed/i.test(n.text)));
check('inventory ledger: 50 blankets delivered', (await db.getStock()).Blankets.delivered === 50);
console.log(`\n${pass} checks passed`); process.exit(process.exitCode || 0);
