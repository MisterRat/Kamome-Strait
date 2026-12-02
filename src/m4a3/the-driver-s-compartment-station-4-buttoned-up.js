/* THE DRIVER'S COMPARTMENT (station 4, buttoned up; PLAN_M4A3_Sherman_Tank 5.4, T2). From TM 9-754 fig. 9 (the driver's control group)
   and fig. 10 (the instrument box) in References/M4A3/Interior photos (the M4A4's; the GAA tank's is close): the two steering levers
   (the laterals) rising from the floor in front of his seat, the clutch (left) and accelerator
   (right) pedals, the gear shift lever on the transmission at his right hand and the parking brake lever behind it (TM 9-759 par. 6:
   'on the right side of the driver, at rear of the transmission'), the hand throttle on the differential above the foot throttle, the transmission's ribbed housing between him and the
   assistant driver, the instrument box on the left sponson turned toward him, his hatch periscope over his head. The hull inside is
   white, as they were painted. Shown only while the player is at station 4's third view (TANK.STN 4: the seat down, looking at the
   panel): the display copies and the far tanks never carry it.
   It moves with the drive train (DRV): the laterals pulled back as far as they are held, the gear lever in its gate (1st and reverse
   to the left, 2nd and 3rd in the middle, 4th and 5th to the right; forward for 1st, 2nd and 4th, back for reverse, 3rd and 5th),
   the accelerator under the foot, the clutch down in a shift, the parking brake lever up when set. The instruments are live: the
   tachometer, speedometer (miles per hour), engine water temperature, oil pressure and level, volts, amperes, fuel, the transmission's
   oil temperature, the clock (the game's), the low oil pressure lamp; the panel itself after TM 9-759 fig. 4 (see dcompPanel). The model's frame: nose +x, up +y, right +z (the hull's 0 at its centre). */
/* the inside's own light: the hatch shut, only a little daylight comes through the periscopes, and the dome light is on */
const DCOMP_MAT = () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x34332d });
const DCOMP = { g: null, lat: [], gear: null, acc: null, clu: null, park: null, cv: null, ctx: null, tex: null, t: 0 };
function dcompBuild() {
  if (DCOMP.g || !TANK.mesh) return;
  const { part, bx, cyl, sph } = GX,
    WH_ = 0xd9d6c8 /* the inside's white */,
    GR = 0x6b6b62,
    DK = 0x2a2a26,
    OD = 0x4f5530,
    P = [];
  const plate = (x, y, z, sx, sy, sz, c, rz) => P.push(part(bx(sx, sy, sz), c || WH_, x, y, z, 0, 0, rz || 0));
  /* the shell: floor, the lower hull's sides between the tracks, the sponsons' floors and sides, the roof, the glacis and the nose
     inside, the bulkhead toward the fighting compartment (behind the seats, in shadow) */
  plate(1.0, 0.46, 0, 2.9, 0.03, 1.62, GR);
  for (const s of [-1, 1]) {
    plate(1.0, 0.74, s * 0.82, 2.9, 0.56, 0.03);
    plate(1.0, 1.0, s * 1.03, 2.9, 0.03, 0.42);
    plate(1.0, 1.43, s * 1.25, 2.9, 0.86, 0.03);
  }
  plate(0.55, 1.86, 0, 1.95, 0.03, 2.5);
  {
    const ax = 1.53,
      ay = 1.89,
      bx_ = 2.463,
      by = 1.02,
      L = Math.hypot(bx_ - ax, ay - by),
      a = Math.atan2(by - ay, bx_ - ax);
    plate((ax + bx_) / 2 - 0.05, (ay + by) / 2 - 0.05, 0, L, 0.03, 2.5, WH_, a);
    plate(2.36, 0.75, 0, 0.03, 0.6, 1.62);
  }
  plate(-0.42, 1.15, 0, 0.03, 1.4, 2.5, DK);
  /* the transmission between the drivers: the ribbed housing and the differential's housing ahead of it */
  P.push(part(cyl(0.3, 0.33, 1.1, 18), 0x8f8d80, 1.65, 0.78, 0.05, 0, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) P.push(part(cyl(0.345, 0.345, 0.03, 18), 0x9c9a8c, 1.25 + i * 0.13, 0.78, 0.05, 0, 0, Math.PI / 2));
  P.push(part(bx(0.5, 0.5, 1.2), 0x8f8d80, 2.15, 0.72, 0.05));
  /* the seats: the driver's on the left, the assistant driver's on the right; their backs */
  for (const z of [-0.52, 0.62]) {
    P.push(part(bx(0.46, 0.08, 0.44), 0x55524a, 0.48, 0.92, z), part(bx(0.07, 0.46, 0.42), 0x55524a, 0.24, 1.17, z));
    P.push(part(cyl(0.035, 0.035, 0.44, 8), GR, 0.48, 0.68, z));
  }
  /* his hatch periscope over his head, the hatch's hinge beam; the siren switch on the left wall (no choke: the primer on the panel
     does its work, TM 9-759 par. 6 j) */
  P.push(part(bx(0.16, 0.3, 0.12), DK, 1.11, 1.7, -0.4), part(bx(0.02, 0.07, 0.1), 0x8fa7b0, 1.03, 1.62, -0.4));
  P.push(part(bx(0.04, 0.05, 0.18), GR, 0.98, 1.08, -1.2));
  /* the hand throttle, bracket mounted on the differential's case above the foot throttle */
  P.push(part(bx(0.06, 0.04, 0.05), GR, 1.86, 1.02, -0.3), part(cyl(0.01, 0.01, 0.14, 6), DK, 1.8, 1.02, -0.3, 0, 0, Math.PI / 2));
  const shell = new THREE.Mesh(new GX.Acc().add(P, new GX.M4()).geometry(), DCOMP_MAT());
  DCOMP.g = new THREE.Group();
  DCOMP.g.add(shell);
  /* a moving part: its parts round a pivot, a group placed at the pivot */
  const mover = (parts, x, y, z) => {
    const m = new THREE.Mesh(new GX.Acc().add(parts, new GX.M4()).geometry(), DCOMP_MAT()),
      g = new THREE.Group();
    g.position.set(x, y, z);
    g.add(m);
    DCOMP.g.add(g);
    return g;
  };
  /* the laterals: from the floor ahead of him, leaning back to his hands; black grips. Pulled, the top comes back toward him */
  for (const z of [-0.7, -0.36]) {
    const lv = [part(cyl(0.018, 0.022, 0.95, 8), GR, -0.12, 0.47, 0, 0, 0, 0.26), part(cyl(0.028, 0.028, 0.15, 8), DK, -0.24, 0.9, 0, 0, 0, 0.26)];
    DCOMP.lat.push(mover(lv, 1.16, 0.48, z));
  }
  /* the parking brake lever on his right, at the rear of the transmission: up when set */
  DCOMP.park = mover([part(cyl(0.013, 0.016, 0.5, 6), GR, 0, 0.25, 0), part(sph(8), DK, 0, 0.5, 0, 0, 0, 0, 0.03, 0.03, 0.03)], 0.8, 0.5, -0.24);
  /* the gear shift lever on the transmission at his right hand: a ball knob with the 1st/reverse button */
  DCOMP.gear = mover([part(cyl(0.014, 0.018, 0.5, 8), GR, 0, 0.25, 0), part(sph(10), DK, 0, 0.5, 0, 0, 0, 0, 0.04, 0.035, 0.04), part(cyl(0.008, 0.008, 0.02, 6), 0xb0a080, 0, 0.54, 0)], 0.95, 1.0, -0.16);
  /* the pedals: clutch left, accelerator right; they pivot at the floor */
  const pedal = (x, z, w) => mover([part(cyl(0.012, 0.012, 0.3, 6), GR, 0, 0.15, 0), part(bx(0.06, 0.18, w), 0x3a3a34, 0.0, 0.3, 0, 0, 0, -0.5)], x, 0.48, z);
  DCOMP.clu = pedal(1.5, -0.72, 0.1);
  DCOMP.acc = pedal(1.5, -0.42, 0.08);
  /* the instrument box on the left sponson, turned toward his eyes: its face a canvas drawn with the live instruments (dcompPanel) */
  DCOMP.cv = document.createElement('canvas');
  DCOMP.cv.width = 640;
  DCOMP.cv.height = 352;
  DCOMP.ctx = DCOMP.cv.getContext('2d');
  DCOMP.tex = new THREE.CanvasTexture(DCOMP.cv);
  const box = new THREE.Group();
  box.position.set(1.18, 1.24, -1.0);
  box.rotation.set(0, -0.86, 0);
  box.rotateX(-0.32);
  const bm = new THREE.Mesh(new GX.Acc().add([part(bx(0.43, 0.25, 0.1), 0x4a4d3a, 0, 0, -0.051)], new GX.M4()).geometry(), DCOMP_MAT());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.225), new THREE.MeshBasicMaterial({ map: DCOMP.tex }));
  box.add(bm, face);
  DCOMP.g.add(box);
  DCOMP.g.visible = false;
  TANK.mesh.add(DCOMP.g);
  dcompPanel(true);
}
/* a round gauge on the panel: centre, radius, the scale's ends (value, angle), its numbers (txt writes them as the dial does), the needle at v */
function dcGauge(c, x, y, r, a0, a1, v0, v1, v, nums, label, txt) {
  c.fillStyle = '#111';
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.strokeStyle = '#9a9a8c';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#e8e4d4';
  c.strokeStyle = '#e8e4d4';
  c.lineWidth = 1.5;
  c.font = 'bold ' + Math.round(r * 0.26) + 'px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const ang = (q) => a0 + ((a1 - a0) * (q - v0)) / (v1 - v0);
  for (const n of nums) {
    const a = ang(n);
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
    c.lineTo(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97);
    c.stroke();
    c.fillText(txt ? txt(n) : String(n), x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66);
  }
  c.font = Math.round(r * 0.18) + 'px sans-serif';
  c.fillText(label, x, y + r * 0.8, r * 0.95) /* in the gap at the foot of the dial, clear of the scale's end numbers */;
  const a = ang(Math.max(v0, Math.min(v1, v)));
  c.strokeStyle = '#f2f0e6';
  c.lineWidth = Math.max(2, r * 0.06);
  c.beginPath();
  c.moveTo(x - Math.cos(a) * r * 0.12, y - Math.sin(a) * r * 0.12);
  c.lineTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84);
  c.stroke();
}
/* the panel's face, after TM 9-759 (the M4A3's own manual, 1942) fig. 4: across the top the six circuit breaker buttons (upper left),
   the fuel cut-off toggle, the magneto (ignition) switch at the top centre, the primer, the starter button, the blackout drive and light
   switches and the two utility outlets; the middle row the panel light rheostat, the 8-day clock, volts, amperes, the transmission's
   oil temperature and the tachometer (hundreds of r.p.m.); the bottom row the fuel tank selector and fuel gage, the engine's water
   temperature, the speedometer in the centre, the engine oil level gage, the oil pressure gage and its red low pressure lamp.
   Redrawn ten times a second while he looks at it */
function dcompPanel(force) {
  const c = DCOMP.ctx;
  if (!c) return;
  const W = 640,
    H = 352,
    rpm = DRV.rpm,
    run = rpm > 300,
    mph = Math.abs(DRV.v) * 2.237,
    TX = '#d8d4c4';
  c.fillStyle = '#4c5040';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = '#2c2f24';
  c.lineWidth = 6;
  c.strokeRect(3, 3, W - 6, H - 6);
  const knob = (x, y, r, col) => {
    c.fillStyle = col || '#222';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const lab = (t, x, y, px) => {
    c.fillStyle = TX;
    c.font = (px || 9) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t, x, y);
  };
  /* the six circuit breaker buttons: H right utility outlet, J left utility outlet, K blackout drive, L siren, M fuel cut-off and hull
     lamps, N panel lights and gages */
  ['R UTIL', 'L UTIL', 'B.O. DR', 'SIREN', 'FUEL C/O', 'GAGES'].forEach((t, i) => {
    const x = 34 + (i % 3) * 42,
      y = 28 + Math.floor(i / 3) * 38;
    knob(x, y, 9, '#c8c4b0');
    knob(x, y, 6, '#8a8676');
    lab(t, x, y + 16, 8);
  });
  /* the fuel cut-off toggle (held right to stop her) and a utility outlet beneath it */
  c.fillStyle = '#333';
  c.fillRect(168, 30, 34, 14);
  c.fillStyle = '#bbb';
  c.fillRect(run ? 172 : 190, 26, 8, 22);
  lab('FUEL CUT-OFF', 185, 58, 8);
  knob(185, 84, 9, '#2a2a24');
  knob(185, 84, 4, '#111');
  /* the magneto switch at the top centre: BOTH (lever left), L, R, OFF */
  knob(270, 56, 40, '#111');
  c.strokeStyle = '#9a9a8c';
  c.lineWidth = 3;
  c.stroke();
  ['BOTH', 'L', 'R', 'OFF'].forEach((t, i) => lab(t, 270 + Math.cos(Math.PI * (1.15 + i * 0.23)) * 27, 56 + Math.sin(Math.PI * (1.15 + i * 0.23)) * 27, 9));
  {
    const a = Math.PI * (run ? 1.15 : 1.84);
    c.strokeStyle = '#e8e4d4';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(270, 66);
    c.lineTo(270 + Math.cos(a) * 30, 66 + Math.sin(a) * 30);
    c.stroke();
    lab('IGNITION', 270, 86, 8);
  }
  /* the primer (pulled and pushed for a cold start), a utility outlet, the starter button, the blackout drive switch, the light switch */
  knob(355, 34, 11, '#9a9a8c');
  knob(355, 34, 6, '#555');
  lab('PRIMER', 355, 52, 8);
  knob(355, 80, 9, '#2a2a24');
  knob(355, 80, 4, '#111');
  knob(405, 46, 12, DRV.crank ? '#ddd' : '#aaa');
  lab('STARTER', 405, 66, 8);
  knob(450, 34, 9, '#777');
  lab('BLACKOUT DRIVE', 450, 52, 8);
  c.fillStyle = '#b8b4a0';
  c.fillRect(478, 18, 44, 24);
  lab('LIGHTS', 500, 30, 8);
  knob(500, 62, 10, '#777');
  /* the middle row */
  knob(26, 206, 18, '#111');
  lab('PANEL', 26, 232, 8);
  const oilP = run ? 30 + Math.min(1, rpm / 2000) * 45 : 0 /* 60 to 80 pounds at work */,
    wt = run ? 150 + 30 * (DRV.heat || 0) : 100 + 50 * (DRV.heat || 0),
    lowOil = oilP < 8 /* the red jewel: below eight pounds */;
  /* the clock (the game's time) */
  {
    const [hh, mm] = (WX.clock() || '12:00').split(':').map(Number),
      x = 100,
      y = 170,
      r = 54;
    knob(x, y, r, '#111');
    c.strokeStyle = '#9a9a8c';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#e8e4d4';
    c.font = 'bold 13px sans-serif';
    for (let i = 1; i <= 12; i++) c.fillText(String(i), x + Math.sin((i / 12) * 6.283) * r * 0.75, y - Math.cos((i / 12) * 6.283) * r * 0.75 + 1);
    c.strokeStyle = '#f2f0e6';
    c.lineWidth = 3;
    const ha = (((hh % 12) + mm / 60) / 12) * 6.283,
      ma = (mm / 60) * 6.283;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5);
    c.moveTo(x, y);
    c.lineTo(x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78);
    c.stroke();
  }
  const A0 = Math.PI * 0.75,
    A1 = Math.PI * 2.25,
    S0 = Math.PI * 1.15,
    S1 = Math.PI * 1.85;
  dcGauge(c, 205, 150, 34, S0, S1, 16, 32, run ? 28 : 24, [16, 24, 32], 'VOLTS DC');
  dcGauge(c, 290, 150, 36, S0, S1, -100, 100, run ? 12 : -8, [-100, 0, 100], 'AMPERES', (n) => String(Math.abs(n)));
  dcGauge(c, 375, 150, 34, A0, A1, 100, 325, 150 + 40 * (DRV.heat || 0), [100, 190, 325], 'OIL TEMP °F');
  dcGauge(c, 520, 160, 64, A0, A1, 0, 3500, rpm, [0, 500, 1000, 1500, 2000, 2500, 3000, 3500], 'R.P.M.', (n) => (n ? String(n / 100) : ''));
  /* the bottom row: the fuel tank selector (L, OFF, R: on the left tank) and the fuel gage */
  knob(36, 300, 20, '#111');
  lab('L  OFF  R', 36, 326, 8);
  c.strokeStyle = '#e8e4d4';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(36, 300);
  c.lineTo(26, 286);
  c.stroke();
  dcGauge(c, 110, 290, 32, S0, S1, 0, 1, DRV.fuel ?? 1, [0, 0.5, 1], 'FUEL', (n) => (n ? (n < 1 ? '½' : 'F') : 'E'));
  dcGauge(c, 200, 296, 34, A0, A1, 100, 260, wt, [100, 180, 260], 'TEMP °F');
  dcGauge(c, 310, 276, 62, A0, A1, 0, 80, mph, [0, 10, 20, 30, 40, 50, 60, 70, 80], 'MILES PER HOUR');
  /* the engine oil level gage: in the green sector */
  knob(420, 296, 30, '#111');
  c.lineWidth = 6;
  c.strokeStyle = '#a03a2a';
  c.beginPath();
  c.arc(420, 296, 22, Math.PI * 1.15, Math.PI * 1.45);
  c.stroke();
  c.strokeStyle = '#3a8a3a';
  c.beginPath();
  c.arc(420, 296, 22, Math.PI * 1.45, Math.PI * 1.85);
  c.stroke();
  {
    const a = Math.PI * 1.7;
    c.strokeStyle = '#f2f0e6';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(420, 296);
    c.lineTo(420 + Math.cos(a) * 22, 296 + Math.sin(a) * 22);
    c.stroke();
  }
  lab('OIL LEVEL', 420, 312, 8);
  dcGauge(c, 505, 296, 34, A0, A1, 0, 120, oilP, [0, 30, 60, 90, 120], 'OIL PRESS');
  knob(585, 300, 11, lowOil ? '#ff4030' : '#5a2a20');
  lab('LOW OIL', 585, 322, 8);
  DCOMP.tex.needsUpdate = true;
}
/* each frame: show it at its view, move the controls, redraw the panel; and the engine's heat (warms with the load, cools at rest) */
function dcompPose(dt) {
  DRV.heat = Math.max(0, Math.min(1.2, (DRV.heat || 0.3) + dt * ((DRV.rpm / 2600) * DRV.thr * 0.004 - ((DRV.heat || 0.3) - 0.3) * 0.002)));
  DRV.fuel = Math.max(0, (DRV.fuel ?? 1) - (Math.abs(DRV.v) * dt) / 177028 /* 110 miles across country on her 174 gallons (TM 9-759 par. 5 j) */);
  const v = STATION.view(),
    on = camMode == 1 && STATION.stn === 4 && v && v.inside && !PHOTO.on;
  if (on && !DCOMP.g) dcompBuild();
  if (!DCOMP.g) return;
  DCOMP.g.visible = !!on;
  /* inside, the hull's outside is not drawn (its lower hull is a solid block over the compartment's floor); nothing outside can be seen
     from in here but through the periscope, which is its own view */
  TANK.mesh.material.visible = !on;
  if (!on) return;
  DCOMP.lat[0].rotation.z = DRV.latL * 0.32;
  DCOMP.lat[1].rotation.z = DRV.latR * 0.32;
  DCOMP.park.rotation.z = DRV.park ? -0.15 : 0.7;
  DCOMP.acc.rotation.z = -DRV.thr * 0.3;
  DCOMP.clu.rotation.z = DRV.shift > 0 ? -0.35 : 0;
  /* the gate: [across (+ to the right), along (+ forward)] for R, N, 1st..5th */
  const G = [[-1, -1], [0, 0], [-1, 1], [0, 1], [0, -1], [1, 1], [1, -1]][DRV.gear] || [0, 0];
  DCOMP.gear.rotation.set(G[0] * 0.18, 0, -G[1] * 0.28);
  DCOMP.t += dt;
  if (DCOMP.t > 0.1) (DCOMP.t = 0), dcompPanel();
}
