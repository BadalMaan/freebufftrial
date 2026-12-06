/* ══════════════════════════════════════════════════════════════════
   FULL SCREEN — shared by every game page.

   One pill in the bottom-right corner: FULL SCREEN fills the screen,
   EXIT FULL SCREEN gives it back (Esc works too). When the app's game frame
   around the page is already full screen, the pill leaves that whole frame
   instead of stacking a second full screen on top of it.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__gpFullscreen) return;
  window.__gpFullscreen = true;

  const doc = document;
  const root = doc.documentElement;

  let parentDoc = null;
  try {
    if (window.parent && window.parent !== window) parentDoc = window.parent.document;
  } catch (err) {
    parentDoc = null;
  }

  const ownFullscreen = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const parentFullscreen = () => {
    if (!parentDoc) return null;
    return parentDoc.fullscreenElement || parentDoc.webkitFullscreenElement || null;
  };

  const style = doc.createElement('style');
  style.textContent = [
    '#gp-fullscreen{position:fixed;right:14px;bottom:14px;z-index:2147483000;',
    'display:inline-flex;align-items:center;gap:7px;padding:9px 14px 10px 13px;border:0;',
    'border-radius:14px;cursor:pointer;background:rgba(12,46,74,.82);color:#fff;',
    'font:800 11px/1 "Inter",system-ui,-apple-system,sans-serif;letter-spacing:.6px;',
    'text-transform:uppercase;box-shadow:0 4px 0 rgba(0,0,0,.28),0 10px 24px rgba(6,30,54,.3);',
    'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);',
    'transition:transform .12s ease,box-shadow .12s ease,background .16s ease;',
    'touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '#gp-fullscreen .gp-fs-icon{font-size:15px;line-height:1;font-family:system-ui,sans-serif}',
    '#gp-fullscreen:hover{background:rgba(20,72,112,.92)}',
    '#gp-fullscreen:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.28)}',
    '#gp-fullscreen.on{background:rgba(14,104,72,.9)}',
    '@media (max-width:560px){#gp-fullscreen{padding:8px 11px 9px;font-size:10px}',
    '#gp-fullscreen .gp-fs-word{display:none}}'
  ].join('');
  doc.head.appendChild(style);

  const btn = doc.createElement('button');
  btn.id = 'gp-fullscreen';
  btn.type = 'button';
  btn.title = 'Full screen';
  btn.innerHTML = '<span class="gp-fs-icon">\u26f6</span><span class="gp-fs-word">Full screen</span>';
  doc.body.appendChild(btn);

  const icon = btn.querySelector('.gp-fs-icon');
  const word = btn.querySelector('.gp-fs-word');

  function paint() {
    const on = !!(ownFullscreen() || parentFullscreen());
    btn.classList.toggle('on', on);
    icon.textContent = on ? '\u2921' : '\u26f6';
    word.textContent = on ? 'Exit full screen' : 'Full screen';
    btn.title = on ? 'Exit full screen' : 'Full screen';
  }

  function enter(el) {
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    } catch (err) {
      /* full screen is optional */
    }
  }

  function leave(target) {
    const exit = target.exitFullscreen || target.webkitExitFullscreen;
    if (!exit) return;
    try {
      const p = exit.call(target);
      if (p && p.catch) p.catch(() => {});
    } catch (err) {
      /* ignore */
    }
  }

  btn.addEventListener('click', () => {
    if (ownFullscreen()) { leave(doc); return; }
    if (parentFullscreen()) { leave(parentDoc); return; }
    enter(root);
  });

  ['fullscreenchange', 'webkitfullscreenchange'].forEach((name) => {
    doc.addEventListener(name, paint);
    if (parentDoc) parentDoc.addEventListener(name, paint);
  });

  paint();
})();
