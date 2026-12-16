// Leaderboard storage on the server, so classes, students and every day's points
// are the same on every device and are never lost with a browser's storage.
//
// Where it is kept:
//   DATABASE_URL set (a Postgres connection string, e.g. a free Neon or Supabase
//   database)  ->  kept in that database: permanent, survives every deploy.
//   otherwise  ->  kept in a JSON file in DATA_DIR (default ./.data). Fine on a
//   computer or a host with a persistent disk; on a free host without a disk the
//   file is wiped when the server restarts, so connect a database there.
//
// Besides the live board, a full copy is kept for every day the board changes
// (one per calendar day), so any day can be looked at or restored later.
//
// Class passcodes are stored only as salted scrypt hashes and are never sent to
// browsers. Opening a class with its passcode gives a token that lets that
// browser change that class only; changes to other classes are ignored.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SECRET = process.env.SESSION_SECRET ? Buffer.from(process.env.SESSION_SECRET) : crypto.randomBytes(32);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const empty = () => ({ classes: [], points: {} });
const todayUtc = () => new Date().toISOString().slice(0, 10);

/* ── storage ──────────────────────────────────────────────────────── */
function fileStore(dir) {
  const live = path.join(dir, 'board.json');
  const daysDir = path.join(dir, 'daily');
  fs.mkdirSync(daysDir, { recursive: true });
  const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
  const writeJson = (file, value) => { const tmp = file + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(value)); fs.renameSync(tmp, file); };
  return {
    kind: 'file',
    async load() { const v = readJson(live); return v && v.doc ? v : { doc: empty(), updatedAt: null }; },
    async save(doc) {
      const updatedAt = new Date().toISOString();
      writeJson(live, { doc, updatedAt });
      writeJson(path.join(daysDir, todayUtc() + '.json'), { doc, savedAt: updatedAt });
      return updatedAt;
    },
    async days() { return fs.readdirSync(daysDir).filter((f) => DAY_RE.test(f.slice(0, 10)) && f.endsWith('.json')).map((f) => f.slice(0, 10)).sort().reverse(); },
    async day(d) { const v = readJson(path.join(daysDir, d + '.json')); return v ? v.doc : null; },
  };
}

async function pgStore(url) {
  const { default: pg } = await import('pg');
  // the connection string's own sslmode is replaced by an explicit setting that
  // works with the hosted databases (Neon, Supabase, Render)
  const u = new URL(url);
  const local = /^(localhost|127\.0\.0\.1|::1)$/.test(u.hostname);
  u.searchParams.delete('sslmode');
  const pool = new pg.Pool({ connectionString: u.toString(), ssl: local ? false : { rejectUnauthorized: false }, max: 3, idleTimeoutMillis: 30000 });
  pool.on('error', (e) => console.error('[board] database connection error:', e.message));
  await pool.query(`
    create table if not exists gp_board (id int primary key, doc jsonb not null, updated_at timestamptz not null default now());
    create table if not exists gp_board_daily (day date primary key, doc jsonb not null, saved_at timestamptz not null default now());
    -- Supabase opens new tables to its public API; row security with no rules
    -- shuts that door (this server signs in as the owner, which is not affected)
    alter table gp_board enable row level security;
    alter table gp_board_daily enable row level security;`);
  return {
    kind: 'database',
    async load() {
      const r = await pool.query('select doc, updated_at from gp_board where id = 1');
      return r.rows[0] ? { doc: r.rows[0].doc, updatedAt: r.rows[0].updated_at.toISOString() } : { doc: empty(), updatedAt: null };
    },
    async save(doc) {
      const text = JSON.stringify(doc);
      const r = await pool.query(
        `insert into gp_board (id, doc, updated_at) values (1, $1::jsonb, now())
         on conflict (id) do update set doc = excluded.doc, updated_at = now() returning updated_at`, [text]);
      await pool.query(
        `insert into gp_board_daily (day, doc, saved_at) values ($2::date, $1::jsonb, now())
         on conflict (day) do update set doc = excluded.doc, saved_at = now()`, [text, todayUtc()]);
      return r.rows[0].updated_at.toISOString();
    },
    async days() { const r = await pool.query("select to_char(day, 'YYYY-MM-DD') as d from gp_board_daily order by day desc"); return r.rows.map((x) => x.d); },
    async day(d) { const r = await pool.query('select doc from gp_board_daily where day = $1::date', [d]); return r.rows[0] ? r.rows[0].doc : null; },
  };
}

let storePromise = null;
function store() {
  if (!storePromise) {
    storePromise = (async () => {
      if (process.env.DATABASE_URL) {
        // never fall back to a file when a database is set: a file would look
        // empty after a restart. Fail this request and try again on the next one;
        // browsers keep their own copy meanwhile and send it once it works.
        try {
          const s = await pgStore(process.env.DATABASE_URL);
          console.log('[board] scores are kept in the database');
          return s;
        } catch (e) {
          storePromise = null;
          console.error('[board] could not open the database:', e.message);
          throw e;
        }
      }
      const dir = path.resolve(process.env.DATA_DIR || '.data');
      console.log('[board] scores are kept in', dir);
      return fileStore(dir);
    })();
  }
  return storePromise;
}

/* ── passcodes and tokens ─────────────────────────────────────────── */
function hashCode(code) {
  const salt = crypto.randomBytes(12).toString('hex');
  return 's1:' + salt + ':' + crypto.scryptSync(String(code), salt, 32).toString('hex');
}
function codeMatches(hash, code) {
  if (!hash || !hash.startsWith('s1:')) return false;
  const [, salt, hex] = hash.split(':');
  const a = Buffer.from(hex, 'hex'), b = crypto.scryptSync(String(code), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// a token is tied to the class and to its current passcode: changing the passcode ends old tokens
const tokenFor = (klass) => crypto.createHmac('sha256', SECRET).update('class|' + klass.id + '|' + (klass.codeHash || '')).digest('base64url');
function tokenOk(klass, token) {
  if (!klass || typeof token !== 'string') return false;
  const a = Buffer.from(token), b = Buffer.from(tokenFor(klass));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ── cleaning what browsers send ──────────────────────────────────── */
const str = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const idOk = (v) => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
function cleanStudents(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).slice(0, 500)
    .filter((s) => s && idOk(s.id) && !seen.has(s.id) && seen.add(s.id))
    .map((s) => ({ id: s.id, name: str(s.name, 60) || 'Student' }));
}
function cleanDays(days) {
  const out = {};
  if (!days || typeof days !== 'object') return out;
  for (const [d, v] of Object.entries(days)) {
    if (!DAY_RE.test(d)) continue;
    const n = Math.round(Number(v));
    if (Number.isFinite(n) && n !== 0) out[d] = Math.max(-1e6, Math.min(1e6, n));
  }
  return out;
}
// what browsers may see: everything but the passcode hashes
const publicDoc = (doc) => ({
  classes: doc.classes.map((c) => ({ id: c.id, name: c.name, code: '', students: c.students })),
  points: doc.points,
});

/* ── merging a browser's copy into the stored board ───────────────── */
function merge(cur, incoming, tokens, migrate) {
  const inClasses = Array.isArray(incoming && incoming.classes) ? incoming.classes.slice(0, 200) : [];
  const inPoints = incoming && incoming.points && typeof incoming.points === 'object' ? incoming.points : {};
  const inById = new Map(inClasses.filter((c) => c && idOk(c.id)).map((c) => [c.id, c]));
  const curById = new Map(cur.classes.map((c) => [c.id, c]));
  const allowed = new Set();
  const classes = [];
  const points = { ...cur.points };
  const takePoints = (oldStudents, newStudents) => {
    const keep = new Set(newStudents.map((s) => s.id));
    for (const s of oldStudents) if (!keep.has(s.id)) delete points[s.id];
    for (const s of newStudents) {
      const days = cleanDays(inPoints[s.id]);
      if (Object.keys(days).length) points[s.id] = days; else delete points[s.id];
    }
  };
  for (const c of cur.classes) {
    if (!tokenOk(c, tokens && tokens[c.id])) { classes.push(c); continue; }
    allowed.add(c.id);
    const next = inById.get(c.id);
    if (!next) { takePoints(c.students, []); continue; }          // the teacher deleted the class
    const students = cleanStudents(next.students);
    const code = str(next.code, 40);
    classes.push({ id: c.id, name: str(next.name, 40) || c.name, codeHash: code ? (codeMatches(c.codeHash, code) ? c.codeHash : hashCode(code)) : c.codeHash, students });
    takePoints(c.students, students);
  }
  // new classes: anyone may start a class (as on the page); the maker gets its token
  for (const c of inClasses) {
    if (!c || !idOk(c.id) || curById.has(c.id)) continue;
    if (!migrate && classes.length >= 200) break;
    const students = cleanStudents(c.students);
    const code = str(c.code, 40);
    const made = { id: c.id, name: str(c.name, 40) || 'Class', codeHash: code ? hashCode(code) : '', students };
    classes.push(made);
    allowed.add(c.id);
    takePoints([], students);
  }
  // points must belong to a student who is still in a class
  const live = new Set(classes.flatMap((c) => c.students.map((s) => s.id)));
  for (const id of Object.keys(points)) if (!live.has(id)) delete points[id];
  const doc = { classes, points };
  const newTokens = {};
  for (const c of classes) if (allowed.has(c.id)) newTokens[c.id] = tokenFor(c);
  return { doc, tokens: newTokens };
}

/* ── HTTP ─────────────────────────────────────────────────────────── */
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));   // one change at a time, never two at once

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}
function readBody(req, limit = 2_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0; const parts = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}
const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || '?';
const fails = new Map();
function tooMany(ip) { const f = fails.get(ip); return !!f && Date.now() - f.t < 10 * 60e3 && f.n >= 10; }
function noteFail(ip) { const now = Date.now(), f = fails.get(ip); if (!f || now - f.t > 10 * 60e3) fails.set(ip, { n: 1, t: now }); else f.n++; if (fails.size > 5000) fails.clear(); }
// only the site's own pages may change scores
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

// Returns true when the request was an /api/board request and has been answered.
export function boardApi(req, res, url) {
  if (!url.startsWith('/api/board')) return false;
  (async () => {
    const s = await store();
    if (url === '/api/board' && req.method === 'GET') {
      const { doc, updatedAt } = await s.load();
      return json(res, 200, { ok: true, storage: s.kind, updatedAt, doc: publicDoc(doc) });
    }
    if (url === '/api/board/days' && req.method === 'GET') {
      return json(res, 200, { ok: true, days: await s.days() });
    }
    if (url.startsWith('/api/board/day/') && req.method === 'GET') {
      const d = url.slice('/api/board/day/'.length);
      if (!DAY_RE.test(d)) return json(res, 400, { ok: false });
      const doc = await s.day(d);
      return doc ? json(res, 200, { ok: true, day: d, doc: publicDoc(doc) }) : json(res, 404, { ok: false });
    }
    if (req.method !== 'POST') return json(res, 405, { ok: false });
    if (!sameOrigin(req)) return json(res, 403, { ok: false });
    const body = await readBody(req);
    if (url === '/api/board/unlock') {
      const ip = clientIp(req);
      if (tooMany(ip)) return json(res, 429, { ok: false, error: 'Too many tries. Wait a few minutes.' });
      return serial(async () => {
        const { doc } = await s.load();
        const klass = doc.classes.find((c) => c.id === body.classId);
        const code = str(body.code, 40);
        if (!klass || !code) return json(res, 400, { ok: false });
        if (!klass.codeHash) { klass.codeHash = hashCode(code); await s.save(doc); }   // a class restored without a passcode takes this one
        else if (!codeMatches(klass.codeHash, code)) { noteFail(ip); return json(res, 403, { ok: false, error: 'That code does not match this class.' }); }
        return json(res, 200, { ok: true, token: tokenFor(klass) });
      });
    }
    if (url === '/api/board/save') {
      return serial(async () => {
        const { doc: cur } = await s.load();
        const migrate = !!body.migrate && cur.classes.length === 0;
        const { doc, tokens } = merge(cur, body.doc, body.tokens || {}, migrate);
        const updatedAt = await s.save(doc);
        return json(res, 200, { ok: true, storage: s.kind, updatedAt, doc: publicDoc(doc), tokens });
      });
    }
    return json(res, 404, { ok: false });
  })().catch((e) => {
    console.error('[board]', e.message);
    if (!res.headersSent) json(res, e.message === 'too large' || e.message === 'bad json' ? 400 : 500, { ok: false, error: 'Could not save right now.' });
  });
  return true;
}
