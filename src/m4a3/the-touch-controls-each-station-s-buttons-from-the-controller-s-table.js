/* ---------- THE M4A3'S TOUCH CONTROLS (phone and tablet): each station's buttons from the controller's table (TPX) ----------
   As the PCE's: every touch button presses the keyboard's own key (the shared THE CONTROLLER AND TOUCH PRESS THE KEYS), so it works
   everywhere the keyboard does.
     the lever (left)        the accelerator: above STOP she goes ahead (the higher, the harder), below it the brakes and, stopped,
                             backing; it stays where it is left (as a hand throttle)
     the arrows (left)       the laterals, held (or tilting the phone, with tilt on)
     the stick (right half)  looks round; at the gunner's sights it lays the 75
     1-5 (right)             the stations: commander, gunner, loader, driver, bow gunner (tap again for the next view)
     FIRE                    the station's trigger (TPX_TRIG's RT, else its LT): fire the 75, give the order, load, the bow gun;
                             where the stick lays the 75 it moves to the left so the right thumb aims and the left fires (the user's rule)
     the station's buttons   bottom left: its rows of TPX, and its other trigger (the coax, the .50) held */
const TTX_LABEL = {
  KeyO: 'MAP',
  KeyM: 'MISSIONS',
  KeyB: 'BRAKE',
  Minus: 'MAP &minus;',
  Equal: 'MAP +',
  KeyG: 'ORDERS',
  Digit1: 'VIEW',
  Digit3: 'VIEW',
  Backspace: 'CLOSE',
  KeyC: 'STATION',
  Space: 'GIVE',
  Digit2: 'SIGHT',
  Digit4: 'VIEW',
  Digit5: 'VIEW',
  KeyT: 'TURRET FRONT',
  KeyQ: '&#9664;',
  KeyE: '&#9654;',
  Enter: 'ENGAGE',
  KeyZ: 'STAB',
  KeyV: 'BATTERY',
  KeyR: 'START',
  KeyX: 'EXTING.',
  KeyF: { cmd: '.50', gun: 'MACHINE GUN', ldr: '.50', bow: 'BOW MG' },
  ShiftLeft: 'CLUTCH',
};
var TTCH = { fw: 0, tu: 0, lever: 0, ctx: null, rows: [], ok: false };
/* the lever: 0..1 from the slider; the bottom third the brakes (and backing when stopped), STOP at a third, ahead above */
function tankLever(v) {
  if (v === null) return;
  TTCH.lever = v < 0.3 ? -(0.3 - v) / 0.3 : v < 0.36 ? 0 : (v - 0.36) / 0.64;
}
/* the station's buttons (#tCtx) and the station bar (#tStn), made once */
function tankTouchInit() {
  if (TTCH.ok) return;
  const box = document.getElementById('tCtx'),
    bar = document.getElementById('tStn');
  if (!box || !bar) return;
  TTCH.ok = true;
  bar.innerHTML = ['CMDR', 'GUNNER', 'LOADER', 'DRIVER', 'BOW'].map((n, i) => '<div class="tb" data-n="' + (i + 1) + '">' + (i + 1) + '<br>' + n + '</div>').join('');
  bar.querySelectorAll('.tb').forEach((el) =>
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pxTap('Digit' + el.dataset.n);
    }),
  );
  box.innerHTML = Array.from({ length: 12 }, (_, i) => '<div class="tb" data-i="' + i + '" style="display:none"></div>').join('');
  box.querySelectorAll('.tb').forEach((el) => {
    const i = +el.dataset.i;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch (_) {
        /* the pointer was already released: harmless */
      }
      const r = TTCH.rows[i];
      if (!r) return;
      el.classList.add('on');
      if (r.hold) pxHold('t' + i, r.key, true);
      else pxTap(r.key);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) =>
      el.addEventListener(ev, () => {
        el.classList.remove('on');
        pxHold('t' + i, null, false);
      }),
    );
  });
}
/* each touch-UI tick (the shared glue, about 12 a second): the lever, the station's buttons and labels */
function tankTouchUI() {
  tankTouchInit();
  pxRepeat();
  /* the lever's bar: where it is set */
  const v = TTCH.lever,
    f = v < 0 ? 0.3 * (1 + v) : 0.36 + 0.64 * v;
  $$('tThrF').style.height = $$('tThrH').style.bottom = f * 100 + '%';
  $$('tThrL').innerHTML = v === 0 ? 'STOP' : v > 0 ? 'AHEAD<br>' + Math.round(v * 100) + '%' : 'BRAKE<br>' + Math.round(-v * 100) + '%';
  const bar = document.getElementById('tStn');
  if (bar) bar.querySelectorAll('.tb').forEach((el) => el.classList.toggle('cur', camMode == 1 && +el.dataset.n === STATION.stn));
  const c = tpxCtx();
  const ck = c + (FM.on ? 'h' : '') + (c === 'cmd' && CMD.menu ? 'o' : '') /* the orders open: their own buttons */;
  if (ck === TTCH.ctx) return;
  TTCH.ctx = ck;
  pxRelease('t');
  /* where the stick lays the 75, FIRE goes to the left thumb (the user's rule: aiming and firing on different thumbs) */
  document.body.classList.toggle('aimMode', c === 'gun');
  const T = TPX_TRIG[c],
    lab = (k) => {
      const l = TTX_LABEL[k];
      return typeof l === 'object' ? l[c] || 'FIRE' : l || k;
    };
  TTCH.rows = tpxRows(c)
    .filter((r) => r[1] !== 'click' && (FM.on || !/\(Hardcore\)/.test(r[2])) /* Hardcore's own buttons only with Hardcore on */)
    .map((r) => ({ key: r[1], label: lab(r[1]), hold: !!r[3] }));
  /* FIRE is the station's main trigger (Space: the main gun, the order, the load; at the driver's the clutch, with Hardcore's gearbox);
     the other trigger is a button, held (the machine gun, the .50; the driver's starter) */
  const mi = c === 'drv' ? 0 : T && T[0] === 'Space' ? 0 : 2,
    oth = T && T[2 - mi] && T[2 - mi] !== T[mi] ? T[2 - mi] : null;
  if (oth && (c !== 'drv' || FM.on)) TTCH.rows.unshift({ key: oth, label: lab(oth), hold: true });
  const box = document.getElementById('tCtx');
  if (box)
    box.querySelectorAll('.tb').forEach((el, i) => {
      const r = TTCH.rows[i];
      el.innerHTML = r ? r.label : '';
      el.style.display = r ? '' : 'none';
    });
  const fb = document.getElementById('tFire'),
    fk = T ? (c === 'drv' ? (FM.use('gearbox') ? T[0] : null) /* the clutch only with Hardcore's gearbox */ : T[mi] || T[2 - mi]) : null;
  TTCH.fire = fk;
  if (fb) {
    fb.innerHTML = fk ? (c === 'gun' ? 'FIRE' : c === 'cmd' ? 'GIVE' : c === 'ldr' ? 'LOAD' : fk === 'ShiftLeft' ? 'CLUTCH' : 'FIRE') : '';
    fb.style.visibility = fk ? '' : 'hidden';
  }
}
/* each frame (the role's pose): the lever and the arrows drive her, the stick looks or lays */
function tankTouchStep(dt) {
  if (!started || !MOB) return void (TTCH.fw = TTCH.tu = 0);
  const tilt = TC.cfg.on && TC.state === 'ok';
  TTCH.fw = TTCH.lever;
  TTCH.tu = (TC.btnY || 0) + (tilt ? TC.tr || 0 : 0);
  const sv = gsightOn();
  if (tilt || !(TC.sr || TC.sp)) return;
  if (sv) {
    const k = 0.35 * (sv.fov / 42) * dt;
    G75.trD -= TC.sr * k;
    G75.elW = Math.max(-0.3, Math.min(0.5, G75.elW - TC.sp * k * 0.6));
  } else (pad.lx = TC.sr), (pad.ly = TC.sp) /* the stick looks round (the frame loop's free look) */;
}
SIMS.add({
  id: 'm4a3',
  touchUI: () => tankTouchUI(),
  thrTouch: (v) => tankLever(v),
  /* FIRE holds the station's trigger key */
  touchBtn: (id, down) => {
    if (id !== 'tFire') return false;
    pxHold('tF', TTCH.fire, down && !!TTCH.fire);
    return true;
  },
});
