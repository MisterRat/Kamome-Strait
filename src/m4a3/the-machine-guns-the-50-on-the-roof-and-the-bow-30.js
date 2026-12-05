/* THE MACHINE GUNS (T4): the .50 M2HB on the turret roof, fired by the commander head out (station 1's first view) or the loader
   head out (station 3's second), and the .30
   M1919A4 in the bow ball mount, fired by the assistant driver (station 5). F, held, fires the one at the player's station (at the
   gunner's, F is the coax: the main in-game gun's piece). Each fires along the player's line of sight (the commander swings the .50 on
   its mount with his head; the bow gun is laid through the bow gunner's periscope, its ball mount about 25 degrees each way), its bullets
   flying and striking like the coax's (G75.shells: the same flight and the same targets), one in five a tracer.
   MG.R: the in-game gun settings, in one place (the user's, 2026-11-26: generic settings first, then the real figures): the bullets'
   muzzle speed (mv, m/s), drag factor (k), effect (dmg, a game setting), the rate of fire (rounds a minute), the rounds carried.
   The real figures (the spec sheet, PLAN_M4A3_Sherman_Tank 3): the .50 M2HB, M2 ball 2,930 ft/s (893 m/s), 450 to 550 rounds a minute,
   600 rounds carried; the bow .30 M1919A4, M2 ball 2,800 ft/s (853 m/s, as the coax), 400 to 550 rounds a minute, firing from the
   tank's 6,750 rounds of .30 that it shares with the coax (G75.coax.n). The .50's drag factor is an estimate (the .30's is the coax's). */
var MG = {
  R: {
    m2: { name: '.50', mv: 893, k: 4.5e-4 /* an estimate */, dmg: 0.5, rate: 500, bullet: true } /* M2 ball */,
    bow: { name: '.30', mv: 853, k: 8.65e-4, dmg: 0.25, rate: 475, bullet: true } /* M2 ball, as the coax */,
  },
  N: { m2: 600 } /* the .50's rounds carried (the bow gun's are the tank's .30: G75.coax.n) */,
  n: { m2: 600 },
  t: { m2: 0, bow: 0 },
  k: { m2: 0, bow: 0 },
  on: null /* the one firing now */,
};
/* where the bow gun fires from: its ball, in the hull's frame (nose +x, up +y, right +z); the .50 fires from its own muzzle (mg50Muzzle) */
const MG_AT = { bow: [2.35, 1.45, 0.45] };
/* the .50 at work (the commander head out, or the loader head out): it swings on its pintle and tilts in its cradle to where he looks,
   at the hand's pace (about 3 rad/s), from 20 degrees down to 80 up (the pintle's cradle: about the split hatch mount's -25 / +80); its
   bullets go where its barrel points */
const MG50_EL = [-20 * (Math.PI / 180), 80 * (Math.PI / 180)];
const mg50Manned = () => camMode == 1 && ((STATION.stn === 1 && STATION.sub === 0 && sarmHand() === '.50') || (STATION.stn === 3 && STATION.sub === 1)) && !PHOTO.on && !ROAM.on;
function mg50Aim(dt) {
  const g = TANK.f50;
  if (!g || !mg50Manned()) return;
  const P = new THREE.Vector3(),
    D = new THREE.Vector3();
  SIMS.cur.eye(P, D);
  TANK.mesh.updateMatrixWorld(true);
  const L = D.applyQuaternion(TANK.tur.getWorldQuaternion(new THREE.Quaternion()).invert()) /* the turret's frame */,
    yaw = Math.atan2(-L.z, L.x),
    el = Math.max(MG50_EL[0], Math.min(MG50_EL[1], Math.asin(Math.max(-1, Math.min(1, L.y))))),
    k = Math.min(1, dt * 12),
    dy = ((yaw - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  g.rotation.y += Math.max(-3 * dt, Math.min(3 * dt, dy * k * 4));
  g.rotation.z += Math.max(-3 * dt, Math.min(3 * dt, (el - g.rotation.z) * k * 4));
}
/* the .50's muzzle and the line of its barrel, in the world */
function mg50Muzzle(p, d) {
  const g = TANK.f50,
    m = M4A3.F50.muz;
  g.updateMatrixWorld(true);
  g.localToWorld(p.set(m[0], m[1], m[2]));
  d.set(1, 0, 0).transformDirection(g.matrixWorld);
}
/* var, not const: the game's reset runs once as the page loads, before this piece is read (MG is then still undefined) */
function mgReset() {
  if (!MG) return;
  MG.n.m2 = MG.N.m2;
  MG.on = null;
}
/* one in-game gun firing this frame: its bullets from p along d */
function mgFire(id, dt, p, d) {
  const R = MG.R[id];
  const box = id === 'bow' ? G75.coax : MG.n /* the bow gun feeds from the tank's .30 */,
    key = id === 'bow' ? 'n' : 'm2';
  if (box[key] <= 0) return;
  MG.t[id] -= dt;
  while (MG.t[id] <= 0 && box[key] > 0) {
    MG.t[id] += 60 / R.rate;
    box[key]--;
    MG.k[id]++;
    const v = d.clone();
    v.x += (Math.random() - 0.5) * 0.003;
    v.y += (Math.random() - 0.5) * 0.003;
    v.z += (Math.random() - 0.5) * 0.003;
    const s = { id, R, p: p.clone(), v: v.normalize().multiplyScalar(R.mv), t: 0, spr: null };
    if (MG.k[id] % 5 === 0) {
      s.spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.spr.scale.set(0.5, 0.5, 1);
      scene.add(s.spr);
    }
    if (G75.shells.length < 200) G75.shells.push(s);
    SND.guns(true);
  }
}
/* each frame: F held at the commander's head-out view fires the .50, at the bow gunner's the .30 */
function mgStep(dt) {
  mg50Aim(dt);
  const fp0 = camMode == 1 && started && !paused && !PHOTO.on && !ROAM.on,
    hand = sarmHand();
  if (hand && hand !== '.50') return void ((MG.on = null), (MG.t.m2 = MG.t.bow = 0), sarmFire(dt, hand, fp0 && kb('coax') > 0)) /* the grease gun or a grenade (the small arms piece) */;
  const st = STATION.stn,
    fp = fp0,
    id = fp && kb('coax') > 0 ? ((st === 1 && STATION.sub === 0) || (st === 3 && STATION.sub === 1) ? 'm2' : st === 5 && STATION.sub === 1 ? 'bow' : null) : null;
  MG.on = id;
  if (!id) return void (MG.t.m2 = MG.t.bow = 0);
  const P = new THREE.Vector3(),
    D = new THREE.Vector3();
  if (id === 'm2') return void (mg50Muzzle(P, D), mgFire('m2', dt, P, D)) /* from its muzzle, along its barrel */;
  SIMS.cur.eye(P, D);
  /* the ball mount turns about 25 degrees each way of her nose: beyond it the bow gun does not bear */
  if (id === 'bow' && D.dot(TANK.toW(new THREE.Vector3(1, 0, 0))) < Math.cos((25 * Math.PI) / 180)) return void (MG.on = null);
  const a = MG_AT[id],
    p = TANK.toW(new THREE.Vector3(a[0], a[1], a[2])).add(pos);
  mgFire(id, dt, p, D);
}
