/* THE CONTROLLER AND TOUCH PRESS THE KEYS (moved from the PCE-842, 2026-11-30, for the M4A3's controller; the PCE plays as before).
   A simulator worked from the keyboard gets its controller and touch buttons by pressing those same keys, so they work everywhere the
   keyboard does and can never disagree with it. Pressing keys: a tap (down and up), or held (down now, repeating as a held key does,
   up when let go). PX.held is keyed by who holds it (the PCE: 'p...' the controller, 't...' the touch buttons, 's...' the touch stick
   at Comms, 'tT' the telegraph lever, 'tF' FIRE; the M4A3: 'p...' the controller); a simulator adds its own fields to PX. */
const PX = { held: {} };
const pxKey = (code, down, rep) =>
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code, repeat: !!rep, bubbles: true }));
const pxTap = (code) => (pxKey(code, true), pxKey(code, false));
function pxHold(id, code, on) {
  const h = PX.held[id];
  if (on && !h) {
    PX.held[id] = { code, t: performance.now(), r: 0 };
    pxKey(code, true);
  } else if (!on && h) {
    delete PX.held[id];
    if (h.code) pxKey(h.code, false);
  }
}
function pxRelease(pre) {
  for (const id in PX.held) if (!pre || id.startsWith(pre)) pxHold(id, null, false);
}
/* held keys repeat like the keyboard's: after 0.35 s, every 70 ms (the engine room's hose, the drills) */
function pxRepeat() {
  const n = performance.now();
  for (const id in PX.held) {
    const h = PX.held[id];
    if (h.code && n - h.t > 350 && n - h.r > 70) {
      h.r = n;
      pxKey(h.code, true, true);
    }
  }
}
