// Model: newsletter subscribers (JSON file; swap for a DB later).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { config } from '../config/index.js';

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const file = () => join(dirname(config.dataFile), 'subscribers.json');

export function validate(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const errors = {};
  if (!email) errors.email = 'Please enter your email.';
  else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = 'Please enter a valid email, like name@example.com.';
  return { errors, value: { email } };
}

export const findAll = () => (existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : []);

// Returns { created: false } when the address is already subscribed.
export function subscribe(email) {
  const all = findAll();
  if (all.some((s) => s.email === email)) return { created: false };
  mkdirSync(dirname(file()), { recursive: true });
  writeFileSync(file(), JSON.stringify([...all, { email, subscribedAt: new Date().toISOString() }], null, 2));
  return { created: true };
}
