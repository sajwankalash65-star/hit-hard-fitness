'use strict';
/**
 * HIT HARD FITNESS - server.js
 *  - Serves the website (public/ folder)
 *  - POST /api/enquiries            : receives contact-form submissions and saves them to Excel
 *  - /admin                         : password-protected dashboard (view, search, filter, download)
 */

require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const store = require('./excelStore');
const { SERVICES, validateEnquiry, resolveTimezone, nowParts, isoDay, isoDate } = require('./helpers');

/* ---------------- Settings ---------------- */
const PORT = Number(process.env.PORT) || 3000;
const TIMEZONE = resolveTimezone(process.env.TIMEZONE || 'Asia/Kolkata');
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const DUP_WINDOW_MS = (Number(process.env.DUPLICATE_WINDOW_MINUTES) || 10) * 60 * 1000;
const ID_WINDOW_MS = 60 * 60 * 1000; // a browser's submission id is remembered for 1 hour

if (ADMIN_PASSWORD.length < 8 || ADMIN_PASSWORD === 'change-this-to-a-strong-password') {
  console.error(
    '\nSTOP: please set a strong ADMIN_PASSWORD (at least 8 characters) in your .env file.\n' +
    'Copy .env.example to .env, change the password, then run the server again.\n'
  );
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1); // only when hosted behind a proxy

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});
app.use(express.json({ limit: '10kb' }));

/* ---------------- Public enquiry API ---------------- */
const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10, // 10 submissions per visitor (IP) every 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Too many submissions. Please wait a few minutes and try again.' },
});

// Duplicate protection (kept in memory, cleaned automatically)
const seenIds = new Map(); // submissionId -> time
const seenContent = new Map(); // hash of mobile+service+message -> time
function isFresh(map, key, windowMs) {
  const t = map.get(key);
  if (t === undefined) return false;
  if (Date.now() - t < windowMs) return true;
  map.delete(key);
  return false;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, t] of seenIds) if (now - t > ID_WINDOW_MS) seenIds.delete(k);
  for (const [k, t] of seenContent) if (now - t > DUP_WINDOW_MS) seenContent.delete(k);
}, 60 * 1000).unref();

app.post('/api/enquiries', enquiryLimiter, async (req, res) => {
  const { valid, errors, honeypot, data } = validateEnquiry(req.body);

  // Spam bots fill the hidden field. Pretend it worked, but save nothing.
  if (honeypot) return res.status(201).json({ ok: true, message: 'Thank you! We have received your enquiry.' });

  if (!valid) {
    const first = Object.values(errors)[0];
    return res.status(400).json({ ok: false, message: first, errors });
  }

  // Same browser attempt sent twice (double click / automatic retry): confirm, don't save again
  if (data.submissionId && isFresh(seenIds, data.submissionId, ID_WINDOW_MS)) {
    return res.status(200).json({ ok: true, duplicate: true, message: 'Your enquiry was already received. Thank you!' });
  }

  // Same enquiry (same mobile + service + message) sent again within the window
  const contentKey = crypto
    .createHash('sha256')
    .update([data.mobile, data.service, data.message.toLowerCase()].join('|'))
    .digest('hex');
  if (isFresh(seenContent, contentKey, DUP_WINDOW_MS)) {
    return res.status(409).json({
      ok: false,
      duplicate: true,
      message: 'We already received this enquiry a few minutes ago. Our team will contact you shortly.',
    });
  }

  // Reserve both keys right now (before any waiting) so two simultaneous requests cannot both pass
  const now = Date.now();
  if (data.submissionId) seenIds.set(data.submissionId, now);
  seenContent.set(contentKey, now);

  const { date, time } = nowParts(TIMEZONE);
  const lead = {
    name: data.name, mobile: data.mobile, email: data.email, age: data.age,
    service: data.service, message: data.message, date, time,
  };

  try {
    const result = await store.saveLead(lead);
    if (result.status === 'queued') {
      console.warn(`Enquiry from ${lead.name} is stored in the pending file (Excel busy).`);
    }
    return res.status(201).json({ ok: true, message: 'Thank you! Your enquiry has been received. Our team will contact you shortly.' });
  } catch (err) {
    // Nothing could be stored: free the keys so the visitor can retry
    if (data.submissionId) seenIds.delete(data.submissionId);
    seenContent.delete(contentKey);
    console.error('Could not store enquiry:', err);
    return res.status(500).json({ ok: false, message: 'Sorry, we could not save your enquiry. Please try again, or contact us on WhatsApp.' });
  }
});

// Any other /api address -> JSON 404 (written so it works on both Express 4 and Express 5)
app.use('/api', (req, res) => res.status(404).json({ ok: false, message: 'Not found.' }));

/* ---------------- Admin area (password protected) ---------------- */
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30, // wrong-password attempts allowed per IP; successful requests are not counted
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many failed attempts. Please try again later.',
});

const safeEqual = (a, b) =>
  crypto.timingSafeEqual(
    crypto.createHash('sha256').update(String(a)).digest(),
    crypto.createHash('sha256').update(String(b)).digest()
  );

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Basic ')) {
    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const i = decoded.indexOf(':');
    if (i > -1) {
      const userOk = safeEqual(decoded.slice(0, i), ADMIN_USER);
      const passOk = safeEqual(decoded.slice(i + 1), ADMIN_PASSWORD);
      if (userOk && passOk) return next();
    }
  }
  res.set('WWW-Authenticate', 'Basic realm="HIT HARD FITNESS Admin", charset="UTF-8"');
  return res.status(401).send('Admin login required.');
}

app.use('/admin', adminLimiter, requireAdmin, (req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  next();
});

app.get('/admin/api/leads', async (req, res) => {
  try {
    const all = await store.getAllLeads();

    const q = String(req.query.search || '').trim().toLowerCase();
    const service = String(req.query.service || '').trim();
    const from = isoDate(String(req.query.from || ''));
    const to = isoDate(String(req.query.to || ''));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(5, parseInt(req.query.limit, 10) || 20));

    const filtered = all
      .filter((r) => {
        if (service && r.service !== service) return false;
        if (from && (!r.dateIso || r.dateIso < from)) return false;
        if (to && (!r.dateIso || r.dateIso > to)) return false;
        if (q) {
          const hay = `${r.name} ${r.mobile} ${r.email} ${r.service} ${r.message}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .reverse(); // newest first

    const pages = Math.max(1, Math.ceil(filtered.length / limit));
    const safePage = Math.min(page, pages);
    const rows = filtered.slice((safePage - 1) * limit, safePage * limit);

    const today = isoDay(TIMEZONE);
    const weekStart = isoDay(TIMEZONE, new Date(Date.now() - 6 * 24 * 60 * 60 * 1000));
    const stats = {
      total: all.length,
      today: all.filter((r) => r.dateIso === today).length,
      last7: all.filter((r) => r.dateIso && r.dateIso >= weekStart).length,
      pending: all.filter((r) => r.pending).length,
    };

    res.json({ ok: true, total: filtered.length, page: safePage, pages, limit, rows, stats, services: SERVICES });
  } catch (err) {
    console.error('Dashboard read failed:', err);
    res.status(503).json({ ok: false, message: 'The Excel file could not be read right now. Please try again in a moment.' });
  }
});

app.get('/admin/api/download', async (req, res) => {
  try {
    await store.flushPending().catch(() => {}); // include any waiting enquiries if possible
    await store.whenIdle();
    res.download(store.FILE_PATH, store.FILE_NAME, (err) => {
      if (err && !res.headersSent) res.status(500).send('Could not download the file.');
    });
  } catch (err) {
    console.error('Download failed:', err);
    if (!res.headersSent) res.status(500).send('Could not download the file.');
  }
});

app.use('/admin', express.static(path.join(__dirname, 'admin')));

/* ---------------- Website ---------------- */
app.use(express.static(path.join(__dirname, 'public')));

/* ---------------- Error handler ---------------- */
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, message: 'Invalid data received.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ ok: false, message: 'Request is too large.' });
  console.error('Unexpected error:', err);
  res.status(500).json({ ok: false, message: 'Something went wrong on the server.' });
});

/* ---------------- Start ---------------- */
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

(async () => {
  try {
    await store.init();
  } catch (err) {
    console.error('Could not prepare the data folder / Excel file:', err);
    process.exit(1);
  }

  const server = app.listen(PORT, () => {
    console.log('\n  HIT HARD FITNESS server is running');
    console.log(`  Website : http://localhost:${PORT}`);
    console.log(`  Admin   : http://localhost:${PORT}/admin   (user: ${ADMIN_USER})`);
    console.log(`  Excel   : ${store.FILE_PATH}\n`);
  });

  // Every 5 minutes, try to move any "pending" enquiries into Excel
  setInterval(() => store.flushPending().catch(() => {}), 5 * 60 * 1000).unref();

  const shutdown = async () => {
    console.log('\nShutting down...');
    server.close();
    await store.whenIdle().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
})();
