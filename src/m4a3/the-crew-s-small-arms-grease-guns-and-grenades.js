/* THE CREW'S SMALL ARMS: GREASE GUNS AND GRENADES (T9; the user's, 2026-12-05). A late Sherman carried five M3 submachine guns (the
   "grease gun", one a man, in place of the early tanks' single Thompson) and twelve hand grenades in two boxes; each man had his M1911A1
   pistol too.
     head out    the commander (1, his first view) and the bow gunner (5, his first view) work them from the hatch: Q / E (the controller's
                 D-pad up / down) choose the weapon in hand (the grease gun, a grenade; the .50 behind the commander's left shoulder is
                 out of his reach); F (the right trigger) held fires the grease gun, a press throws a grenade
     bailed out  the crew come out with their grease guns and the grenades left: a squad of their own beside her (INF), short-ranged and
                 quick, throwing a grenade at the enemy who come within 25 m
   The real figures: the M3, .45 ACP 920 ft/s (280 m/s), about 450 rounds a minute, the tank's .45 about 600 rounds (twenty magazines;
   an estimate from the stowage lists); its drag factor an estimate. The Mk II fragmentation grenade: thrown about 30 m (here 15 m/s),
   a fuse of 4 to 5 s (4.5), deadly close (3 m) and wounding out to about 10 m (a chance falling to nothing). The player's side is
   real in both modes (figs' rule). */
var SARM = {
  R: { m3: { name: 'M3', mv: 280, k: 2.5e-3 /* an estimate */, dmg: 0.25, rate: 450, bullet: true } },
  N: { m3: 600, gren: 12 },
  n: { m3: 600, gren: 12 },
  hand: { 1: 0, 5: 0 },
  t: 0,
  gT: 0,
  prev: false,
  G: [] /* grenades in flight or lying: { p, v, t, m } */,
  crew: null /* the bailed-out crew's squad */,
};
const SARM_LIST = { 1: ['M3', 'GRENADE'], 5: ['M3', 'GRENADE'] } /* the .50 is out of the commander's reach: on its pintle behind his left shoulder, it is fired standing on the engine deck behind the turret */,
  SARM_NAME = { '.50': '.50 MACHINE GUN', M3: 'M3 GREASE GUN', GRENADE: 'HAND GRENADE' },
  SARM_GREN = { v: 15, fuse: 4.5, kill: 3, cas: 10 };
/* head out at a station that has the small arms */
const sarmOut = () => camMode == 1 && STATION.sub === 0 && (STATION.stn === 1 || STATION.stn === 5) && !PHOTO.on && !ROAM.on;
const sarmHand = () => (sarmOut() ? SARM_LIST[STATION.stn][SARM.hand[STATION.stn]] : null);
function sarmPick(d) {
  const L = SARM_LIST[STATION.stn];
  SARM.hand[STATION.stn] = (SARM.hand[STATION.stn] + d + L.length) % L.length;
  note('IN HAND: ' + SARM_NAME[sarmHand()]);
  return true;
}
function sarmReset() {
  if (!SARM) return;
  for (const g of SARM.G) scene.remove(g.m);
  Object.assign(SARM, { n: { m3: SARM.N.m3, gren: SARM.N.gren }, t: 0, gT: 0, prev: false, G: [], crew: null });
}
/* the readout's line (the top-left box) at a head-out station with the small arms */
function sarmText() {
  const h = sarmHand();
  if (!h) return '';
  return 'IN HAND <b>' + SARM_NAME[h] + '</b> (Q / E)<br>' + (h === '.50' ? '.50 <b>' + MG.n.m2 + '</b> &middot; ' : '') + '.45 <b>' + SARM.n.m3 + '</b> &middot; GRENADES <b>' + SARM.n.gren + '</b>';
}
/* a grenade thrown from p with velocity v */
function sarmThrow(p, v) {
  if (SARM.n.gren <= 0) return false;
  SARM.n.gren--;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshLambertMaterial({ color: 0x3c4a2a }));
  m.position.copy(p);
  scene.add(m);
  SARM.G.push({ p: p.clone(), v: v.clone(), t: 0, m });
  return true;
}
/* F at a head-out station with the grease gun or a grenade in hand */
function sarmFire(dt, hand, held) {
  SARM.gT -= dt;
  const P = new THREE.Vector3(),
    D = new THREE.Vector3();
  if (hand === 'GRENADE') {
    if (held && !SARM.prev && SARM.gT <= 0) {
      SIMS.cur.eye(P, D);
      if (!sarmThrow(P.addScaledVector(D, 0.4), D.clone().multiplyScalar(SARM_GREN.v).add(new THREE.Vector3(0, 3, 0)))) note('NO GRENADES LEFT');
      else SARM.gT = 1.5;
    }
    SARM.prev = held;
    return;
  }
  SARM.prev = held;
  if (!held) return void (SARM.t = 0);
  if (SARM.n.m3 <= 0) return;
  SIMS.cur.eye(P, D);
  SARM.t -= dt;
  while (SARM.t <= 0 && SARM.n.m3 > 0) {
    SARM.t += 60 / SARM.R.m3.rate;
    SARM.n.m3--;
    const v = D.clone();
    v.x += (Math.random() - 0.5) * 0.012;
    v.y += (Math.random() - 0.5) * 0.012;
    v.z += (Math.random() - 0.5) * 0.012;
    if (G75.shells.length < 200) G75.shells.push({ id: 'm3', R: SARM.R.m3, p: P.clone().addScaledVector(D, 0.5), v: v.normalize().multiplyScalar(SARM.R.m3.mv), t: 0, spr: null });
    SND.guns(true);
  }
}
/* a grenade bursts: the men near it, both sides, and the tank-hunters */
function sarmBurst(p) {
  const G = SARM_GREN,
    hit = (d) => d < G.kill || Math.random() < 0.6 * (1 - d / G.cas);
  explode(p.clone(), 1.5);
  fxAdd(p.clone(), 0x5a5040, 1.5, 6, 2, 1, false);
  for (const s of INF.sq) for (const m of infAlive(s)) {
    const d = m.m.position.distanceTo(p);
    if (d < G.cas && hit(d)) infFell(m);
  }
  if (typeof EN5 !== 'undefined')
    for (const e of EN5.men) {
      if (e.t.dead || e.st === 'done') continue;
      const d = e.g.position.distanceTo(p);
      if (d < G.cas && hit(d)) infFell({ hunter: e, m: e.g });
    }
  for (const t of T) if (!t.dead && t.c && t.side === 'jp' && t.type !== 'man' && t.type !== 'cave' && t.c.distanceTo(p) < G.kill) damage(t, 0.5) /* a gun's crew, a nest */;
}
/* each frame: the grenades fly, roll and burst; the bailed-out crew throw theirs */
function sarmStep(dt) {
  for (let i = SARM.G.length - 1; i >= 0; i--) {
    const g = SARM.G[i];
    g.t += dt;
    g.v.y -= 9.81 * dt;
    g.p.addScaledVector(g.v, dt);
    const gh = BA.GH(g.p.x, g.p.z) + 0.05;
    if (g.p.y < gh) (g.p.y = gh), g.v.multiplyScalar(0.3), (g.v.y = Math.abs(g.v.y) * 0.2);
    g.m.position.copy(g.p);
    if (g.t >= SARM_GREN.fuse) {
      sarmBurst(g.p);
      scene.remove(g.m);
      SARM.G.splice(i, 1);
    }
  }
  /* the crew on foot: a grenade at an enemy within 25 m, one every 4 s while they last */
  const c = SARM.crew;
  if (c && SARM.n.gren > 0 && (SARM.gT -= dt) <= 0) {
    const live = infAlive(c);
    if (live.length) {
      const p0 = live[0].m.position.clone().setY(live[0].m.position.y + 1.5),
        f = infFoes('us', p0, 25)[0];
      if (f) {
        const to = f.m.position.clone().sub(p0),
          fl = 1.2 /* s in the air */;
        sarmThrow(p0, new THREE.Vector3(to.x / fl, (to.y + 0.5 * 9.81 * fl * fl) / fl, to.z / fl));
        SARM.gT = 4;
      }
    }
  }
}
/* the crew bail out: five (or those left) beside her, a squad of their own with the grease guns (short reach, quick) and the grenades */
function sarmBail() {
  const n = Math.max(1, TDMG.crew || 5),
    side = TANK.toW(new THREE.Vector3(-1.5, 0, 3.2)).add(pos);
  const s = infSquad('us', side.x, side.z, [], n, TANK.hdg);
  s.crew = true;
  s.name = 'THE CREW';
  s.reach = 120 /* m: a grease gun's reach, well inside a rifle's */;
  s.hit = 0.06 /* quick at short range: more than a rifleman's chance a second (INF.S.usHit), an estimate */;
  SARM.crew = s;
  SARM.gT = 2;
  iphSay('COMMANDER', 'GRAB THE GREASE GUNS AND THE GRENADES - GET BEHIND HER');
}
