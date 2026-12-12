// Password gate for the whole site. Every page, game, picture and model stays
// locked until the right password is entered once on this device.
//
// The password itself is not stored here, only its scrypt hash.
// To change it, set SITE_PASSWORD in the host's environment settings.
// SESSION_SECRET (a long random value; render.yaml asks Render to generate one)
// signs the "unlocked" cookie so it cannot be forged.
import crypto from 'node:crypto';

const SALT = 'global-arena-gate-v1';
const DEFAULT_HASH = '7bcff6053134cbf52bd91bd584ba2fedd734f9b79b7698b5467e0b9edf775907';
const hashOf = pw => crypto.scryptSync(String(pw), SALT, 32, { N: 16384, r: 8, p: 1 });
const PASS_HASH = process.env.SITE_PASSWORD ? hashOf(process.env.SITE_PASSWORD) : Buffer.from(DEFAULT_HASH, 'hex');
const SECRET = process.env.SESSION_SECRET
  ? Buffer.from(process.env.SESSION_SECRET)
  : crypto.createHash('sha256').update('session|' + PASS_HASH.toString('hex')).digest();

const COOKIE = 'ga_pass';
const DAYS = 30;

function sign(exp) { return crypto.createHmac('sha256', SECRET).update('ok|' + exp).digest('base64url'); }
function makeToken() { const exp = Date.now() + DAYS * 864e5; return exp + '.' + sign(exp); }
function validToken(t) {
  if (!t) return false;
  const [exp, mac] = t.split('.');
  if (!exp || !mac || !(Number(exp) > Date.now())) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
const isHttps = req => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
// the host's proxy appends the real address last; earlier entries can be faked by the visitor
const clientIp = req => (req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || '?';
// only same-site paths are allowed as the page to return to
const safeNext = n => (typeof n === 'string' && /^\/(?![\/\\])[^\s]*$/.test(n) && !n.startsWith('/__')) ? n : '/';

// slow down guessing: 8 wrong tries per 10 minutes from one address
const fails = new Map();
function tooMany(ip) {
  const now = Date.now(), f = fails.get(ip);
  if (!f || now - f.t > 10 * 60e3) return false;
  return f.n >= 8;
}
function noteFail(ip) {
  const now = Date.now(), f = fails.get(ip);
  if (!f || now - f.t > 10 * 60e3) fails.set(ip, { n: 1, t: now }); else f.n++;
  if (fails.size > 5000) fails.clear();
}

function loginPage(next, message) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f6ecd7">
<title>Global Playground · Enter password</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#1f2a44;
  background:radial-gradient(900px 600px at 15% 10%,#ffe7b8 0%,transparent 60%),radial-gradient(900px 700px at 90% 90%,#cfe8ff 0%,transparent 60%),#f6ecd7;
  display:grid;place-items:center;padding:max(20px,env(safe-area-inset-top)) 18px max(20px,env(safe-area-inset-bottom))}
.card{width:min(420px,100%);background:#fff;border-radius:28px;padding:34px 28px 28px;text-align:center;
  box-shadow:0 30px 60px -24px rgba(60,40,10,.35),0 0 0 1px rgba(0,0,0,.04)}
.logo{width:76px;height:76px;margin:0 auto 16px;border-radius:24px;display:grid;place-items:center;font-size:40px;
  background:linear-gradient(150deg,#ff9f1c,#ff5e5b);box-shadow:0 14px 28px -10px rgba(255,94,91,.6)}
h1{font-size:28px;line-height:1.1;font-weight:900;letter-spacing:-.01em}
p.sub{margin-top:8px;color:#6b7280;font-weight:600;font-size:15px}
form{margin-top:24px;display:flex;flex-direction:column;gap:12px}
.field{position:relative}
input{width:100%;font:700 18px system-ui,sans-serif;color:#1f2a44;padding:16px 56px 16px 18px;border-radius:16px;
  border:2px solid #e5e7eb;background:#f9fafb;outline:none;transition:border-color .15s,background .15s}
input:focus{border-color:#3b82f6;background:#fff}
.eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;border-radius:12px;background:none;font-size:20px;cursor:pointer}
button.go{font:800 18px system-ui,sans-serif;color:#fff;border:0;border-radius:16px;padding:16px;cursor:pointer;
  background:linear-gradient(150deg,#2f80ff,#1257c9);box-shadow:0 14px 26px -12px rgba(18,87,201,.8);transition:transform .12s}
button.go:active{transform:scale(.98)}
.err{color:#be123c;font-weight:700;font-size:14px;background:#ffe4e6;border-radius:12px;padding:10px 12px}
.foot{margin-top:18px;font-size:12px;color:#9ca3af;font-weight:600}
@media (max-height:520px){.card{padding:20px 22px}.logo{width:54px;height:54px;font-size:28px;margin-bottom:10px;border-radius:18px}h1{font-size:22px}form{margin-top:14px}}
</style></head>
<body>
<main class="card">
  <div class="logo">🎮</div>
  <h1>Global Playground</h1>
  <p class="sub">Enter the password to start playing</p>
  <form method="post" action="/__login" autocomplete="on">
    <input type="hidden" name="next" value="${esc(next)}">
    ${message ? `<div class="err" role="alert">${esc(message)}</div>` : ''}
    <div class="field">
      <input id="pw" type="password" name="password" placeholder="Password" autocomplete="current-password" required autofocus aria-label="Password">
      <button class="eye" type="button" aria-label="Show password" onclick="var i=document.getElementById('pw');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'👁️':'🙈'">👁️</button>
    </div>
    <button class="go" type="submit">Enter 🚀</button>
  </form>
  <div class="foot">Global Punjabi Classes</div>
</main>
</body></html>`;
}

function sendLogin(req, res, next, message, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'SAMEORIGIN', 'X-Content-Type-Options': 'nosniff'
  });
  res.end(req.method === 'HEAD' ? undefined : loginPage(next, message));
}

// Returns true when the request was answered here (login page, login form, logout, refusal);
// false when the visitor is unlocked and the file may be served.
export function gate(req, res, url) {
  if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('ok'); return true; }

  if (url === '/__logout') {
    res.writeHead(303, { Location: '/', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${isHttps(req) ? '; Secure' : ''}`, 'Cache-Control': 'no-store' });
    res.end(); return true;
  }

  if (url === '/__login' && req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const form = new URLSearchParams(body), next = safeNext(form.get('next')), ip = clientIp(req);
      if (tooMany(ip)) { sendLogin(req, res, next, 'Too many tries. Please wait 10 minutes and try again.', 429); return; }
      const given = hashOf(form.get('password') || '');
      if (crypto.timingSafeEqual(given, PASS_HASH)) {
        fails.delete(ip);
        res.writeHead(303, {
          Location: next, 'Cache-Control': 'no-store',
          'Set-Cookie': `${COOKIE}=${makeToken()}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; SameSite=Lax${isHttps(req) ? '; Secure' : ''}`
        });
        res.end();
      } else {
        noteFail(ip);
        sendLogin(req, res, next, 'Wrong password. Please try again.', 401);
      }
    });
    return true;
  }

  if (validToken(cookies(req)[COOKIE])) return false;

  // locked: pages get the password screen, everything else is refused
  const ext = (url.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
  if (ext === '' || ext === '.html' || url === '/__login') {
    const next = safeNext(url === '/__login' ? '/' : (req.url || '/'));
    sendLogin(req, res, next, '');
  } else {
    res.writeHead(401, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }).end('locked');
  }
  return true;
}
