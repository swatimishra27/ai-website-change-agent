// Model: contact-message validation + persistence (JSON file; swap for a DB later).
// Keep the rules in sync with website/client/src/sections/Contact/Contact.jsx
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from '../config/index.js';

export const LIMITS = { nameMin: 2, nameMax: 60, messageMin: 10, messageMax: 500, emailMax: 254 };
const NAME_RE = /^\p{L}[\p{L}\p{M}\s'.-]*$/u;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

const text = (v) => (typeof v === 'string' ? v.trim() : '');

export function validate(body = {}) {
  const value = { name: text(body.name), email: text(body.email), message: text(body.message) };
  const errors = {};

  if (!value.name) errors.name = 'Please enter your name.';
  else if (value.name.length < LIMITS.nameMin) errors.name = `Name must be at least ${LIMITS.nameMin} characters.`;
  else if (value.name.length > LIMITS.nameMax) errors.name = `Name must be ${LIMITS.nameMax} characters or fewer.`;
  else if (!NAME_RE.test(value.name)) errors.name = 'Use letters only (spaces, apostrophes, dots and hyphens are fine).';

  if (!value.email) errors.email = 'Please enter your email.';
  else if (value.email.length > LIMITS.emailMax || !EMAIL_RE.test(value.email)) errors.email = 'Please enter a valid email, like name@example.com.';

  if (!value.message) errors.message = 'Please write a message.';
  else if (value.message.length < LIMITS.messageMin) errors.message = `Message must be at least ${LIMITS.messageMin} characters.`;
  else if (value.message.length > LIMITS.messageMax) errors.message = `Message must be ${LIMITS.messageMax} characters or fewer.`;

  return { errors, value };
}

// Hidden form field that real users never fill in.
export const isSpam = (body = {}) => text(body.company) !== '';

export function findAll() {
  return existsSync(config.dataFile) ? JSON.parse(readFileSync(config.dataFile, 'utf8')) : [];
}

export function create(entry) {
  const record = { ...entry, receivedAt: new Date().toISOString() };
  mkdirSync(dirname(config.dataFile), { recursive: true });
  writeFileSync(config.dataFile, JSON.stringify([...findAll(), record], null, 2));
  return record;
}
