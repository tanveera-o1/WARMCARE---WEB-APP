export const SELF_SIGNUP_ROLES = ['DONOR', 'NGO', 'SHELTER', 'VOLUNTEER']; // ADMIN is never self-signup

export function validateEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter a valid email address.';
}
// Matches the Cognito password policy we will set: 8+ chars, upper, lower, number, symbol.
export function validatePassword(v) {
  if (v.length < 8) return 'Use at least 8 characters.';
  if (!/[a-z]/.test(v) || !/[A-Z]/.test(v)) return 'Use both uppercase and lowercase letters.';
  if (!/\d/.test(v)) return 'Add at least one number.';
  if (!/[^A-Za-z0-9]/.test(v)) return 'Add at least one symbol, like ! or @.';
  return '';
}
export function validateName(v) {
  return v.trim().length >= 2 ? '' : 'Enter your name (at least 2 characters).';
}
