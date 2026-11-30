/* THE MACHINE GUNS (T4): the .50 M2HB on the turret roof, fired by the commander head out (station 1's first view), and the .30
   M1919A4 in the bow ball mount, fired by the assistant driver (station 5). F, held, fires the one at the player's station (at the
   gunner's, F is the coax: the main in-game gun's piece). Each fires along the player's line of sight (the commander swings the .50 on
   its mount with his head; the bow gun is laid through the bow gunner's periscope, its ball mount about 25 degrees each way), its bullets
   flying and striking like the coax's (G75.shells: the same flight and the same targets), one in five a tracer.
   MG.R: the in-game gun settings, in one place: generic for now (the user's, 2026-11-26: generic settings first, the real figures
   later), the bullets' muzzle speed (mv, m/s), drag factor (k) and effect (dmg), the rate of fire (rounds a minute), the rounds carried. */
var MG = {
  R: {
    m2: { name: '.50', mv: 850, k: 5e-4, dmg: 0.5, rate: 500, bullet: true } /* game setting */,
    bow: { name: '.30', mv: 850, k: 8.6e-4, dmg: 0.25, rate: 500, bullet: true } /* game setting */,
  },
  N: { m2: 600, bow: 2000 } /* rounds carried: game settings */,
  n: { m2: 600, bow: 2000 },
  t: { m2: 0, bow: 0 },
  k: { m2: 0, bow: 0 },
  on: null /* the one firing now */,
};
/* where each sits on her (the model's frame: nose +x, up +y, right +z): the .50 on its mount ahead of the cupola; the bow gun's ball */
const MG_AT = { m2: [0.15, 3.15, 0.42], bow: [2.35, 1.45, 0.45] };
/* var, not const: the game's reset runs once as the page loads, before this piece is read (MG is then still undefined) */
function mgReset() {
  if (!MG) return;
  MG.n.m2 = MG.N.m2;
  MG.n.bow = MG.N.bow;
  MG.on = null;
}
/* one in-game gun firing this frame: its bullets from p along d */
function mgFire(id, dt, p, d) {
  const R = MG.R[id];
  if (MG.n[id] <= 0) return;
  MG.t[id] -= dt;
  while (MG.t[id] <= 0 && MG.n[id] > 0) {
    MG.t[id] += 60 / R.rate;
    MG.n[id]--;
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
  }
}
/* each frame: F held at the commander's head-out view fires the .50, at the bow gunner's the .30 */
function mgStep(dt) {
  const st = STATION.stn,
    fp = camMode == 1 && started && !paused && !PHOTO.on && !ROAM.on,
    id = fp && kb('coax') > 0 ? (st === 1 && STATION.sub === 0 ? 'm2' : st === 5 && STATION.sub === 1 ? 'bow' : null) : null;
  MG.on = id;
  if (!id) return void (MG.t.m2 = MG.t.bow = 0);
  const P = new THREE.Vector3(),
    D = new THREE.Vector3();
  SIMS.cur.eye(P, D);
  /* the ball mount turns about 25 degrees each way of her nose: beyond it the bow gun does not bear */
  if (id === 'bow' && D.dot(TANK.toW(new THREE.Vector3(1, 0, 0))) < Math.cos((25 * Math.PI) / 180)) return void (MG.on = null);
  const a = MG_AT[id],
    p = TANK.toW(new THREE.Vector3(a[0], a[1], a[2])).add(pos);
  mgFire(id, dt, p, D);
}
