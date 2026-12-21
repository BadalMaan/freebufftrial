/* Shared teacher lock. window.teacherUnlock() shows a password box and answers
   true once the teacher password is typed (remembered until the tab is closed).
   window.teacherCheck(text) answers whether a password is right.
   Only a salted SHA-256 of the password is kept here, never the password. */
(() => {
  'use strict';
  const HASH = '741a7b32e99a9db456948cc6bbd4e66ba6c3760587ab49e1e6817c3fbe6fa48c';
  const SALT = 'pww::admin::v1::';
  const KEY = 'gp-teacher-ok';

  // small SHA-256 for pages opened without crypto.subtle (plain http, some app views)
  function sha256js(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = bytes.length, total = ((len + 9 + 63) >> 6) << 6, m = new Uint8Array(total);
    m.set(bytes); m[len] = 0x80;
    const bits = len * 8; m[total - 4] = bits >>> 24; m[total - 3] = bits >>> 16; m[total - 2] = bits >>> 8; m[total - 1] = bits;
    const w = new Uint32Array(64), r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < total; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function sha256(str) {
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fall through */ }
    return sha256js(str);
  }
  window.teacherCheck = async (pw) => (await sha256(SALT + String(pw || '').trim())) === HASH;
  const remembered = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } };

  const css = `
  #tLock{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:16px;background:rgba(30,20,70,.4);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:"Baloo 2","Segoe UI",system-ui,sans-serif}
  #tLock .bx{width:min(380px,94vw);padding:24px 22px 20px;border-radius:30px;background:#fff;text-align:center;box-shadow:0 0 0 6px rgba(255,255,255,.5),0 40px 80px -24px rgba(30,20,70,.7);animation:tlIn .4s cubic-bezier(.3,1.6,.5,1)}
  @keyframes tlIn{from{transform:scale(.7);opacity:0}}
  #tLock .ic{font-size:44px;line-height:1}
  #tLock h3{margin:6px 0 2px;font-size:24px;font-weight:800;color:#3b2a7a}
  #tLock p{margin:0 0 12px;font-size:15px;font-weight:700;color:#7a7499}
  #tLock input{width:100%;box-sizing:border-box;height:52px;padding:0 16px;border-radius:16px;border:2.5px solid #e4e1fb;outline:none;font:800 20px "Baloo 2",sans-serif;color:#1e2447;text-align:center}
  #tLock input:focus{border-color:#8b7cf6}
  #tLock .er{min-height:20px;margin:6px 0 4px;font-weight:800;font-size:14px;color:#e11d48}
  #tLock .bt{display:grid;grid-template-columns:1fr 1.4fr;gap:10px}
  #tLock button{border:0;cursor:pointer;font:800 19px "Baloo 2",sans-serif;padding:11px 10px 8px;border-radius:16px}
  #tLock .c{background:#f1effc;color:#4c3d91}
  #tLock .o{color:#fff;background:linear-gradient(150deg,#a78bfa,#6d28d9);box-shadow:0 5px 0 #4c1d95}
  #tLock .bx.shake{animation:tlShake .4s}
  @keyframes tlShake{25%,75%{transform:translateX(-8px)}50%{transform:translateX(8px)}}`;

  window.teacherUnlock = () => new Promise((res) => {
    if (remembered()) return res(true);
    if (!document.getElementById('tLockCss')) { const s = document.createElement('style'); s.id = 'tLockCss'; s.textContent = css; document.head.appendChild(s); }
    const el = document.createElement('div'); el.id = 'tLock';
    el.innerHTML = `<form class="bx" autocomplete="off"><div class="ic">🔒</div><h3>Teacher only</h3><p>Type the teacher password to edit the words.</p>
      <input type="password" placeholder="Password" aria-label="Teacher password"><div class="er"></div>
      <div class="bt"><button type="button" class="c">Cancel</button><button type="submit" class="o">Open 🔓</button></div></form>`;
    document.body.appendChild(el);
    const inp = el.querySelector('input'), box = el.querySelector('.bx');
    setTimeout(() => inp.focus(), 50);
    const close = (ok) => { el.remove(); res(ok); };
    el.querySelector('.c').onclick = () => close(false);
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(false); });
    box.onsubmit = async (e) => {
      e.preventDefault();
      if (await window.teacherCheck(inp.value)) { try { sessionStorage.setItem(KEY, '1'); } catch (er) { /* private mode */ } close(true); return; }
      el.querySelector('.er').textContent = 'Wrong password. Ask the teacher.';
      box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); inp.select();
    };
  });
})();
