import { HttpError } from './rules.mjs';
export const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
// API Gateway can send group claims as an array OR a string like "[NGO]".
export function readGroups(raw) {
  if (Array.isArray(raw)) return raw;
  return String(raw || '').replace(/[\[\]"]/g, '').split(/[\s,]+/).filter(Boolean);
}
export function getUser(event) {
  const c = event.requestContext?.authorizer?.jwt?.claims || {};
  if (!c.sub) throw new HttpError(401, 'Please log in.');
  const groups = readGroups(c['cognito:groups']);
  return { id: c.sub, name: c.name || c.email || 'WarmCare user', email: c.email || '', groups, role: groups[0] || '' };
}
export const needRole = (user, ...roles) => { if (!roles.some((r) => user.groups.includes(r))) throw new HttpError(403, 'Your role cannot do this.'); };
export const text = (v, max) => String(v ?? '').trim().slice(0, max);
