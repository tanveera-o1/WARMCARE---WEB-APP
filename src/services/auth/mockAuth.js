// LOCAL DEV MODE ONLY. Accounts live in this browser's localStorage.
// This is NOT real security. Real security comes from Amazon Cognito.
const USERS_KEY = 'warmcare_dev_users';
const SESSION_KEY = 'warmcare_dev_session';

export const DEMO_ACCOUNTS = [
  { id: 'dev-donor', name: 'Aarav Mehta', email: 'donor@warmcare.test', role: 'DONOR', pwPlain: 'Donor@1234', verified: true, area: 'Indiranagar' },
  { id: 'dev-ngo', name: 'WinterAid Foundation', email: 'ngo@warmcare.test', role: 'NGO', pwPlain: 'Ngo@1234', verified: true, area: 'Koramangala' },
  { id: 'dev-shelter', name: 'Hope Night Shelter', email: 'shelter@warmcare.test', role: 'SHELTER', pwPlain: 'Shelter@1234', verified: true, area: 'Shivajinagar' },
  { id: 'dev-volunteer', name: 'Riya Sharma', email: 'volunteer@warmcare.test', role: 'VOLUNTEER', pwPlain: 'Volunteer@1234', verified: true, area: 'HSR Layout' },
  { id: 'dev-admin', name: 'Demo Admin', email: 'admin@warmcare.test', role: 'ADMIN', pwPlain: 'Admin@1234', verified: true, area: 'Central' },
];

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

async function users() {
  const existing = read(USERS_KEY, []);
  const list = Array.isArray(existing) ? [...existing] : [];
  let changed = false;

  for (const demo of DEMO_ACCOUNTS) {
    if (!list.some((u) => u.email === demo.email)) {
      list.push({
        id: demo.id,
        name: demo.name,
        email: demo.email,
        role: demo.role,
        pw: await hash(demo.pwPlain),
        verified: true,
        active: true,
        area: demo.area,
        createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
      });
      changed = true;
    }
  }

  for (const u of list) {
    if (u.verified === undefined) { u.verified = true; changed = true; }
    if (u.active === undefined) { u.active = true; changed = true; }
  }

  if (changed) write(USERS_KEY, list);
  return list;
}

const publicUser = ({ id, name, email, role, verified = true, active = true, area = '' }) => ({
  id, name, email, role, verified, active, area,
});

export function listLocalUsers() {
  return read(USERS_KEY, []).map(publicUser);
}

export function updateLocalUser(id, patch) {
  const list = read(USERS_KEY, []);
  const next = list.map((u) => (u.id === id ? { ...u, ...patch } : u));
  write(USERS_KEY, next);
  const current = read(SESSION_KEY, null);
  if (current && current.id === id) {
    write(SESSION_KEY, { ...current, ...patch });
  }
  return next.find((u) => u.id === id) ? publicUser(next.find((u) => u.id === id)) : null;
}

export const mockAuth = {
  mode: 'local',
  async signUp({ name, email, password, role }) {
    const list = await users();
    const e = email.trim().toLowerCase();
    if (list.some((u) => u.email === e)) throw new Error('An account with this email already exists.');
    const needsAdminCheck = role === 'NGO' || role === 'SHELTER';
    list.push({
      id: crypto.randomUUID(),
      name: name.trim(),
      email: e,
      role,
      pw: await hash(password),
      verified: !needsAdminCheck,
      active: true,
      area: 'City Center',
      createdAt: new Date().toISOString(),
    });
    write(USERS_KEY, list);
    return { needsConfirmation: false };
  },
  async confirm() { return true; },
  async signIn(email, password) {
    const u = (await users()).find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.pw !== (await hash(password))) throw new Error('Wrong email or password.');
    if (u.active === false) throw new Error('This account has been suspended by an administrator.');
    const pub = publicUser(u);
    write(SESSION_KEY, pub);
    return pub;
  },
  async signOut() { localStorage.removeItem(SESSION_KEY); },
  async getCurrentUser() {
    const session = read(SESSION_KEY, null);
    if (!session) return null;
    const list = await users();
    const fresh = list.find((u) => u.id === session.id);
    if (!fresh || fresh.active === false) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return publicUser(fresh);
  },
  async getIdToken() { return null; },
};
