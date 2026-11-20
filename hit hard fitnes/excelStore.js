'use strict';
/**
 * excelStore.js
 * Everything that touches the Excel file lives here.
 *
 * Safety features:
 *  - Writes are queued, so two visitors submitting at the same moment never clash.
 *  - The file is never edited in place. We write a temporary file and then swap it in,
 *    so a crash can never leave a half-written (corrupt) Excel file.
 *  - Existing rows are only ever added to. Nothing is deleted or overwritten.
 *  - A dated backup copy is made automatically (last 30 days are kept).
 *  - If Excel can't be written (for example the file is open in Excel on Windows),
 *    the enquiry is kept in data/pending_leads.jsonl and moved into Excel automatically
 *    as soon as the file is free. No enquiry is lost.
 */

const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const ExcelJS = require('exceljs');
const { toIso } = require('./helpers');

const DATA_DIR = path.join(__dirname, 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const FILE_NAME = 'HIT_HARD_FITNESS_Leads.xlsx';
const FILE_PATH = path.join(DATA_DIR, FILE_NAME);
const PENDING_PATH = path.join(DATA_DIR, 'pending_leads.jsonl');
const UNREADABLE_PATH = path.join(DATA_DIR, 'pending_unreadable.log');
const SHEET_NAME = 'Leads';
const BACKUPS_TO_KEEP = 30;

const COLUMNS = [
  { header: 'S.No', width: 8 },
  { header: 'Full Name', width: 26 },
  { header: 'Mobile Number', width: 17 },
  { header: 'Email Address', width: 32 },
  { header: 'Age', width: 8 },
  { header: 'Selected Service', width: 28 },
  { header: 'Message', width: 55 },
  { header: 'Submission Date', width: 18 },
  { header: 'Submission Time', width: 18 },
];

/* ---------------- Simple queue: one Excel operation at a time ---------------- */
let chain = Promise.resolve();
function enqueue(task) {
  const result = chain.then(task);
  chain = result.catch(() => {}); // keep the queue alive even if one task fails
  return result;
}
const whenIdle = () => chain;

/* ---------------- File helpers ---------------- */
async function atomicWrite(workbook) {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE_PATH}.${process.pid}.tmp`;
  try {
    await workbook.xlsx.writeFile(tmp);
    await fsp.rename(tmp, FILE_PATH); // swaps the new file in
  } catch (err) {
    await fsp.rm(tmp, { force: true }).catch(() => {});
    throw err;
  }
}

function styleHeader(ws) {
  const row = ws.getRow(1);
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE50914' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = { bottom: { style: 'medium', color: { argb: 'FFB80F18' } } };
  });
}

async function createEmptyFile() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'HIT HARD FITNESS Website';
  wb.created = new Date();
  const ws = wb.addWorksheet(SHEET_NAME, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = COLUMNS.map((c) => ({ header: c.header, width: c.width }));
  styleHeader(ws);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };
  await atomicWrite(wb);
  console.log(`Created new Excel file: ${FILE_PATH}`);
}

async function ensureFile() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE_PATH)) await createEmptyFile();
}

async function loadWorkbook() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(FILE_PATH); // throws if the file is locked or damaged (we never overwrite it then)
  const ws = wb.getWorksheet(SHEET_NAME) || wb.worksheets[0];
  if (!ws) throw new Error('The Excel file has no worksheet.');
  return { wb, ws };
}

async function backupOncePerDay() {
  const day = new Date().toISOString().slice(0, 10);
  const dest = path.join(BACKUP_DIR, `HIT_HARD_FITNESS_Leads_${day}.xlsx`);
  try {
    await fsp.mkdir(BACKUP_DIR, { recursive: true });
    await fsp.copyFile(FILE_PATH, dest, fs.constants.COPYFILE_EXCL); // fails if today's backup exists
    const files = (await fsp.readdir(BACKUP_DIR)).filter((f) => f.endsWith('.xlsx')).sort();
    for (const old of files.slice(0, Math.max(0, files.length - BACKUPS_TO_KEEP))) {
      await fsp.rm(path.join(BACKUP_DIR, old), { force: true });
    }
  } catch (err) {
    if (err.code !== 'EEXIST' && err.code !== 'ENOENT') console.warn('Backup warning:', err.message);
  }
}

/* ---------------- Pending file (safety net) ---------------- */
async function readPending() {
  let text;
  try {
    text = await fsp.readFile(PENDING_PATH, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  const leads = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      leads.push(JSON.parse(line));
    } catch {
      await fsp.appendFile(UNREADABLE_PATH, line + '\n', 'utf8').catch(() => {}); // never silently drop data
    }
  }
  return leads;
}
const appendPending = (lead) => fsp.appendFile(PENDING_PATH, JSON.stringify(lead) + '\n', 'utf8');
const clearPending = () => fsp.rm(PENDING_PATH, { force: true });

/* ---------------- Writing rows ---------------- */
function addLeadRow(ws, l) {
  const row = ws.addRow([null, l.name, l.mobile, l.email, l.age, l.service, l.message, l.date, l.time]);
  row.getCell(1).value = row.number - 1; // S.No
  row.alignment = { vertical: 'top', wrapText: true };
  row.getCell(3).numFmt = '@'; // keep mobile number as text
  [1, 5, 8, 9].forEach((i) => {
    row.getCell(i).alignment = { vertical: 'top', horizontal: 'center' };
  });
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD9D9D9' } },
      bottom: { style: 'thin', color: { argb: 'FFD9D9D9' } },
      left: { style: 'thin', color: { argb: 'FFD9D9D9' } },
      right: { style: 'thin', color: { argb: 'FFD9D9D9' } },
    };
    if (row.number % 2 === 0) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F7F7' } };
    }
  });
}

async function appendRows(batch) {
  await ensureFile();
  await backupOncePerDay();
  const { wb, ws } = await loadWorkbook();
  for (const lead of batch) addLeadRow(ws, lead);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: Math.max(2, ws.rowCount), column: COLUMNS.length } };
  await atomicWrite(wb);
}

/** Saves one enquiry. Resolves { status: 'saved' | 'queued' }. Rejects only if nothing could be stored. */
function saveLead(lead) {
  return enqueue(async () => {
    let pending = [];
    let pendingReadable = true;
    try {
      pending = await readPending();
    } catch (err) {
      pendingReadable = false;
      console.error('Could not read pending file:', err.message);
    }

    try {
      await appendRows([...pending, lead]);
    } catch (err) {
      console.error('Excel write failed, keeping the enquiry safely in the pending file:', err.message);
      await appendPending(lead); // if even this fails, the error goes back to the caller
      return { status: 'queued' };
    }

    if (pendingReadable && pending.length) {
      await clearPending().catch((err) => console.error('Could not clear pending file:', err.message));
    }
    return { status: 'saved' };
  });
}

/** Moves any enquiries waiting in the pending file into Excel. */
function flushPending() {
  return enqueue(async () => {
    const pending = await readPending();
    if (!pending.length) return 0;
    await appendRows(pending);
    await clearPending();
    console.log(`Moved ${pending.length} pending enquiries into Excel.`);
    return pending.length;
  });
}

/* ---------------- Reading rows (for the admin dashboard) ---------------- */
function cellText(cell, kind) {
  const v = cell.value;
  if (v === null || v === undefined) return '';
  const pad = (n) => String(n).padStart(2, '0');
  if (v instanceof Date) {
    if (kind === 'date') return `${pad(v.getUTCDate())}-${pad(v.getUTCMonth() + 1)}-${v.getUTCFullYear()}`;
    if (kind === 'time') {
      const h = v.getUTCHours();
      return `${pad(h % 12 || 12)}:${pad(v.getUTCMinutes())}:${pad(v.getUTCSeconds())} ${h < 12 ? 'AM' : 'PM'}`;
    }
    return v.toISOString();
  }
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join('');
    if ('result' in v) return String(v.result ?? '');
    if ('text' in v) return String(v.text ?? '');
    return '';
  }
  return String(v);
}

async function parseExcel() {
  const { ws } = await loadWorkbook();
  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return; // header
    const name = cellText(row.getCell(2));
    const mobile = cellText(row.getCell(3));
    const email = cellText(row.getCell(4));
    const service = cellText(row.getCell(6));
    const message = cellText(row.getCell(7));
    const date = cellText(row.getCell(8), 'date');
    const time = cellText(row.getCell(9), 'time');
    if (!name && !mobile && !email && !service && !message) return; // skip blank rows
    const ageNum = Number(cellText(row.getCell(5)));
    rows.push({
      serial: Number(row.getCell(1).value) || n - 1,
      name, mobile, email,
      age: Number.isFinite(ageNum) && ageNum > 0 ? ageNum : '',
      service, message, date, time,
      dateIso: toIso(date),
      pending: false,
    });
  });
  return rows;
}

let cache = { key: null, rows: [] };

/** All enquiries: rows from Excel, followed by any still waiting in the pending file. */
function getAllLeads() {
  return enqueue(async () => {
    let rows = [];
    let stat = null;
    try {
      stat = await fsp.stat(FILE_PATH);
    } catch {
      stat = null;
    }
    if (stat) {
      const key = `${stat.mtimeMs}:${stat.size}`;
      if (cache.key === key) {
        rows = cache.rows;
      } else {
        rows = await parseExcel();
        cache = { key, rows };
      }
    }
    const pending = (await readPending().catch(() => [])).map((p) => ({
      serial: null, name: p.name, mobile: p.mobile, email: p.email, age: p.age,
      service: p.service, message: p.message, date: p.date, time: p.time,
      dateIso: toIso(p.date), pending: true,
    }));
    return [...rows, ...pending];
  });
}

/** Call once when the server starts. */
function init() {
  return enqueue(async () => {
    await ensureFile();
    try {
      await loadWorkbook();
    } catch (err) {
      console.error(
        '\nWARNING: the Excel file could not be opened (is it open in Excel, or damaged?).\n' +
        'New enquiries will be kept safely in data/pending_leads.jsonl and added automatically later.\n' +
        `Reason: ${err.message}\n`
      );
    }
  }).then(() => flushPending().catch((err) => console.warn('Pending enquiries not moved yet:', err.message)));
}

module.exports = { init, saveLead, flushPending, getAllLeads, whenIdle, FILE_PATH, FILE_NAME };
