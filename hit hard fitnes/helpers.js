'use strict';
/**
 * helpers.js
 * Server-side validation + date/time helpers (no external packages needed).
 */

// Must match the options in the website's "Select Service" dropdown.
const SERVICES = [
  'Gym Membership',
  'Personal Training',
  'Weight Loss Programs',
  'Muscle Building',
  'Strength & Conditioning',
  'Fat Loss Transformation',
  'Customized Workout Plans',
  'Yoga Classes',
  'Physiotherapy',
  'Diet Plan',
];

// Removes invisible control characters (keeps tab, new line, carriage return).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (v) =>
  typeof v === 'string' || typeof v === 'number' ? String(v).replace(CONTROL_CHARS, '').trim() : '';

/**
 * Validates and normalises one enquiry. Never trust the browser: this runs on the server.
 * Returns { valid, errors, honeypot, data }.
 */
function validateEnquiry(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = {};

  // Full name: letters (any language), spaces, dot, apostrophe, hyphen. 2-80 chars.
  const name = clean(b.name).replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{M}][\p{L}\p{M}.'\- ]{1,79}$/u.test(name)) {
    errors.name = 'Please enter your full name (2 to 80 letters).';
  }

  // Mobile: Indian 10-digit number starting with 6-9. Accepts +91 / 91 / 0 prefix.
  const mobileRaw = clean(b.mobile).replace(/[\s\-()]/g, '');
  const m = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(mobileRaw);
  const mobile = m ? m[1] : '';
  if (!m) errors.mobile = 'Please enter a valid 10-digit mobile number.';

  // Email
  const email = clean(b.email).toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  // Age: whole number 10-100
  const ageStr = clean(b.age);
  const age = /^\d{1,3}$/.test(ageStr) ? Number(ageStr) : NaN;
  if (!(age >= 10 && age <= 100)) errors.age = 'Age must be a number between 10 and 100.';

  // Service: must be one of the allowed options
  const service = clean(b.service);
  if (!SERVICES.includes(service)) errors.service = 'Please select a valid service.';

  // Message: optional, max 1000 characters
  const message = clean(b.message).replace(/\r\n?/g, '\n');
  if (message.length > 1000) errors.message = 'Message must be 1000 characters or fewer.';

  // Optional unique id created by the browser for each form attempt (duplicate protection)
  const idRaw = clean(b.submissionId);
  const submissionId = /^[A-Za-z0-9-]{8,64}$/.test(idRaw) ? idRaw : '';

  // Hidden "website" field: real visitors never fill it, spam bots usually do.
  const honeypot = clean(b.website) !== '';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    honeypot,
    data: { name, mobile, email, age, service, message, submissionId },
  };
}

/* ---------------- Date & time helpers ---------------- */

function resolveTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz });
    return tz;
  } catch {
    return 'Asia/Kolkata';
  }
}

/** Returns { date: "12-11-2026", time: "03:17:45 PM" } in the given time zone. */
function nowParts(timeZone, d = new Date()) {
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone, day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d).replace(/\//g, '-');
  const time = new Intl.DateTimeFormat('en-US', {
    timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  }).format(d).replace(/ /g, ' ');
  return { date, time };
}

/** "YYYY-MM-DD" for the given moment in the given time zone. */
function isoDay(timeZone, d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(d);
}

/** "12-11-2026" -> "2026-11-12" (empty string if the format is wrong). */
function toIso(ddmmyyyy) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(ddmmyyyy || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

/** Accepts only "YYYY-MM-DD" (used for the dashboard date filters). */
function isoDate(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
}

module.exports = { SERVICES, validateEnquiry, resolveTimezone, nowParts, isoDay, toIso, isoDate };
