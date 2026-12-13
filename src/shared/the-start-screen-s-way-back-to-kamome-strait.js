/* THE WAY BACK TO KAMOME STRAIT'S MAIN MENU. Every simulator is its own page (the user's, 2026-12-13); opened from Kamome Strait's main
   menu it carries ?ks=<the menu's address>, and its start screen then offers "Main menu" to go back there. Opened on its own (the
   single-page games always remain) there is no such button. Only an address on this page's own site (or a file beside it) is followed. */
(() => {
  const row = $$('goRow'),
    ks = new URLSearchParams(location.search).get('ks');
  if (!row || !ks) return;
  let u;
  try {
    u = new URL(ks, location.href);
  } catch (e) {
    return;
  }
  if (u.protocol !== location.protocol || (u.protocol !== 'file:' && u.origin !== location.origin)) return;
  const b = document.createElement('button');
  b.id = 'ksMenu';
  b.textContent = '◀ Main menu';
  b.style.cssText = 'margin-top:10px;background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.35)';
  b.onclick = () => (location.href = u.href);
  row.after(b);
})();
