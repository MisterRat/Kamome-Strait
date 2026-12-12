/* ---------- THE M4A3'S CONTROLLER: each station's buttons from one table (the PCE's pattern) ----------
   The tank is worked from the keyboard; the controller presses those same keys (the shared THE CONTROLLER AND TOUCH PRESS THE KEYS), so
   it works everywhere the keyboard does and can never disagree with it. Everywhere:
     left stick   drives her: up the accelerator, down the brakes (stopped, backs her), left / right the laterals (at the map board it
                  moves the cursor)
     right stick  looks round, the view staying where it is left (at the gunner's sights it aims the in-game gun, finer in the
                  narrow sights); a click of it (R3) centres the turret, at every station (the user's, 2026-12-12)
     LB / RB      the station before / after (from the chase view: back to the station)
     Y the camera (shared), Back the pause menu, Start restarts, L3 the manual; both bumpers held 1.5 s bail out (shared)
   Each station's own jobs are TPX's rows [controller slot, key, what it does, hold]: slots 0 A, 1 B, 2 X, 11 R3, 12 / 13 / 14 / 15 the
   D-pad up / down / left / right. Its triggers are TPX_TRIG: [LT key, what, RT key, what], each held while the trigger is. */
/* the D-pad (the user's, 2026-12-05): right the fire extinguishers and left the next view (or position) everywhere, unless the station
   needs them; up / down the station's own pair (the gears, the rounds, the map's zoom); in the commander's orders up / down choose,
   right gives the order, left closes the orders (TPX.cmdo, while they are open) */
const TPX = {
  chase: [
    [0, 'KeyO', 'minimap on / off'],
    [1, 'KeyB', 'parking brake'],
    [14, 'KeyC', 'to the station'],
  ],
  cmd: [
    [0, 'KeyG', "the orders: the driver's, again the gunner's, again the radio, again closed"],
    [12, 'KeyQ', 'the weapon in hand: before (head out: the grease gun, a grenade)'],
    [13, 'KeyE', 'the weapon in hand: next (head out)'],
    [14, 'Digit1', 'next view: buttoned up, the map board, head out'],
  ],
  cmdo: [
    [0, 'KeyG', "the next page of orders (the driver's, the gunner's, the radio), then closed"],
    [12, 'KeyQ', 'the order above', 1],
    [13, 'KeyE', 'the order below', 1],
    [15, 'Space', 'give the order'],
    [14, 'Backspace', 'close the orders'],
  ],
  map: [
    [0, 'click', 'place, pick or drag a waypoint (the left stick moves the cursor)'],
    [12, 'Equal', 'zoom in'],
    [13, 'Minus', 'zoom out'],
    [15, 'Enter', 'engage / disengage the route'],
    [14, 'Digit1', 'next view: head out'],
  ],
  gun: [
    [1, 'KeyZ', 'the stabilizer on / off (Hardcore)'],
    [12, 'KeyQ', 'the round before (AP, HE, smoke)'],
    [13, 'KeyE', 'the next round'],
    [14, 'Digit2', 'next sight: M10C 1x, 6x, M70F telescope'],
  ],
  ldr: [
    [12, 'KeyQ', 'the round your hand goes to: before (Hardcore)'],
    [13, 'KeyE', 'the round your hand goes to: next (Hardcore)'],
    [14, 'Digit3', 'next position: head out at the .50 / back to the breech'],
  ],
  drv: [
    [0, 'KeyV', 'battery switch (Hardcore)'],
    [1, 'KeyB', 'parking brake'],
    [12, 'KeyE', 'gear up (Hardcore)'],
    [13, 'KeyQ', 'gear down (Hardcore)'],
    [14, 'Digit4', 'next view: buttoned up (periscope), the controls, head out'],
  ],
  bow: [
    [12, 'KeyQ', 'the weapon in hand: before (head out: the grease gun, a grenade)'],
    [13, 'KeyE', 'the weapon in hand: next (head out)'],
    [14, 'Digit5', 'next view: the periscope over the bow gun, head out'],
  ],
};
/* the triggers at each station: [LT key, what, RT key, what]; the same everywhere (the user's, 2026-12-05): the left trigger the
   station's main job (the main gun, the order, the load), as the mouse's left button; the right trigger the machine gun, as its right */
const TPX_TRIG = {
  chase: null,
  cmd: ['Space', 'give the order chosen', 'KeyF', 'the weapon in hand, held (head out: the grease gun; a grenade, a press)'],
  map: null,
  gun: ['Space', 'fire the main gun', 'KeyF', 'the machine gun, held'] /* as the mouse: left the main gun, right the machine gun */,
  ldr: ['Space', 'load: take the round, ram it, close the breech', 'KeyF', 'the .50 machine gun, held (head out)'],
  drv: ['ShiftLeft', 'clutch, held (Hardcore)', 'KeyR', 'starter, held (Hardcore)'] /* R3 centres the turret */,
  bow: ['KeyF', 'the bow gun, held (head out: the weapon in hand)', 'KeyF', 'the bow gun, held (head out: the weapon in hand)'],
};
/* rows every station has, where its own table leaves the slot free */
const TPX_ALL = [
  [11, 'KeyT', 'centre the turret (keyboard: T)'] /* R3, everywhere (the user's, 2026-12-12; was X) */,
  [15, 'KeyX', 'the fire extinguishers'],
];
const TPX_SLOT = { 0: 'A button', 1: 'B button', 2: 'X button', 11: 'R3', 12: 'D-pad &uarr;', 13: 'D-pad &darr;', 14: 'D-pad &larr;', 15: 'D-pad &rarr;' };
/* the analog driving: the left stick (the drive train reads it) */
var TPAD = { fw: 0, tu: 0, cur: null, A: false, ctx: '' };
/* where the player is: which row of TPX */
function tpxCtx() {
  if (camMode != 1) return 'chase';
  const v = STATION.view() || {};
  if (STATION.stn === 1) return v.map ? 'map' : 'cmd';
  return { 2: 'gun', 3: 'ldr', 4: 'drv', 5: 'bow' }[STATION.stn] || 'chase';
}
function tpxRows(c) {
  if (c === 'cmd' && CMD.menu) c = 'cmdo' /* the orders open: the D-pad works them */;
  return [...TPX[c], ...TPX_ALL.filter((r) => !TPX[c].some((o) => o[0] === r[0]))];
}
const tpxStn = (d) => pxTap('Digit' + (camMode != 1 ? STATION.stn || 4 : ((STATION.stn - 1 + d + 5) % 5) + 1));
const tpxDz = (v, d) => (Math.abs(v) < (d || 0.15) ? 0 : (v - Math.sign(v) * (d || 0.15)) / (1 - (d || 0.15)));
/* each frame, after the shared buttons (the role's padStep) */
function tankPad(gp, edge, held, dt) {
  if (PHOTO.on || ROAM.on || crashed) {
    pxRelease('p');
    TPAD.fw = TPAD.tu = 0;
    return;
  }
  const c = tpxCtx(),
    a = gp.axes,
    lx = tpxDz(a[0] || 0),
    ly = tpxDz(a[1] || 0),
    rx = tpxDz(a[2] || 0, 0.12),
    ry = tpxDz(a[3] || 0, 0.12);
  if (c !== TPAD.ctx) {
    pxRelease('p');
    if (TPAD.A && TPAD.cur) NAVCHART.up(TPAD.cur[0], TPAD.cur[1]);
    TPAD.A = false;
    TPAD.ctx = c;
  }
  if (edge(4)) tpxStn(-1);
  if (edge(5)) tpxStn(1);
  for (const [s, code, , hold] of tpxRows(c)) {
    if (code === 'click') continue;
    if (hold) pxHold('p' + s, code, held(s));
    else if (edge(s)) pxTap(code);
  }
  const T = TPX_TRIG[c],
    lt = gp.buttons[6] && gp.buttons[6].value > 0.3,
    rt = gp.buttons[7] && gp.buttons[7].value > 0.3;
  const same = !!(T && T[2] && T[2] === T[0]) /* both triggers the same key (the bow gun) */;
  pxHold('pLT', T && T[0], !!(T && T[0] && (same ? lt || rt : lt)));
  pxHold('pRT', T && T[2], !!(T && T[2] && rt && !same));
  /* the sticks: the left drives (or moves the map board's cursor), the right looks (or lays the in-game gun at the sights) */
  if (c === 'map') {
    TPAD.fw = TPAD.tu = 0;
    if (!TPAD.cur) TPAD.cur = [NAVCHART.W / 2, NAVCHART.H / 2];
    const sp = 520 * dt;
    TPAD.cur[0] = Math.max(0, Math.min(NAVCHART.W, TPAD.cur[0] + lx * sp));
    TPAD.cur[1] = Math.max(0, Math.min(NAVCHART.H, TPAD.cur[1] + ly * sp));
    if (lx || ly) NAVCHART.move(TPAD.cur[0], TPAD.cur[1]);
    if (edge(0)) (TPAD.A = true), NAVCHART.down(TPAD.cur[0], TPAD.cur[1], 0);
    else if (TPAD.A && !held(0)) (TPAD.A = false), NAVCHART.up(TPAD.cur[0], TPAD.cur[1]);
    if (NAVCHART.setCur) NAVCHART.setCur(TPAD.cur[0], TPAD.cur[1]);
  } else {
    TPAD.fw = -ly;
    TPAD.tu = lx;
    if (NAVCHART.setCur && TPAD.cur) NAVCHART.setCur(null);
  }
  const sv = gsightOn();
  if (sv) {
    /* the right stick lays the in-game gun, its rate with the sight's field */
    const k = 0.35 * (sv.fov / 42) * dt;
    G75.trD -= rx * k;
    G75.elW = Math.max(-0.3, Math.min(0.5, G75.elW - ry * k * 0.6));
    pad.lx = pad.ly = 0;
  } else {
    pad.lx = rx;
    pad.ly = ry;
  }
  pad.p = pad.r = pad.y = pad.thr = 0 /* the shared flying axes are not hers */;
  pxRepeat();
}
/* the controls box's controller lines, from the table */
function tankPadHelp(c) {
  const L = ['<b>L-stick</b> ' + (c === 'map' ? 'the cursor' : 'drives') + ' &middot; <b>R-stick</b> ' + (c === 'gun' ? 'aims the main gun' : 'looks round') + ' &middot; <b>LB / RB</b> station'],
    T = TPX_TRIG[c];
  if (T) L.push([T[0] ? '<b>LT</b> ' + T[1] : '', T[2] && T[2] !== T[0] ? '<b>RT</b> ' + T[3] : ''].filter(Boolean).join(' &middot; '));
  const t = tpxRows(c)
    .filter((r) => FM.on || !/\(Hardcore\)/.test(r[2]) /* Hardcore's own buttons only with it on */)
    .map((r) => '<b>' + TPX_SLOT[r[0]] + '</b> ' + r[2].replace(/ \(.*\)$/, '').replace(/:.*$/, ''));
  for (let i = 0; i < t.length; i += 3) L.push(t.slice(i, i + 3).join(' &middot; '));
  return L;
}
/* the Controls page's controller rows: every station's buttons */
function tankPadDoc() {
  const name = { chase: 'Chase view', cmd: 'Commander (1)', map: 'Map board (1, third view)', gun: 'Gunner (2)', ldr: 'Loader (3)', drv: 'Driver (4)', bow: 'Bow gunner (5)' };
  return Object.keys(TPX).map((c) => [
    name[c],
    () => {
      const T = TPX_TRIG[c];
      return (
        (T && T[0] ? '<b>LT</b> ' + T[1] + ' &middot; ' : '') +
        (T && T[2] && T[2] !== T[0] ? '<b>RT</b> ' + T[3] + ' &middot; ' : '') +
        tpxRows(c)
          .map((r) => '<b>' + TPX_SLOT[r[0]] + '</b> ' + r[2])
          .join(' &middot; ')
      );
    },
    '',
    0,
  ]);
}
SIMS.add({ id: 'm4a3', padStep: (gp, edge, held, dt) => tankPad(gp, edge, held, dt), r3: () => {} /* R3 is TPX_ALL's centre the turret, not the shared centre the view */ });
