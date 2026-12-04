/* THE ENEMY'S ANTI-TANK IN-GAME GUN: the Type 1 47 mm (PLAN_M4A3_Sherman_Tank 9; T5; References/Type 1 47mm). Dug in, sited on a gap
   or a lane for a flank shot, it holds its fire until she is close (Huber: every weapon held its fire until the tank team was near),
   then lays and fires; its first round may miss, each after it comes closer. Its muzzle flash and the dust it raises are what the crew
   see of it. It is a target (T): the 75's HE or AP on it knocks it out; rounds and bullets striking near it make its crew duck
   (suppressed for a few seconds).
   The model from the references: the barrel 2.25 m (L48) in its cradle, the shield, two rubber-tyred wheels, the split trail, in a pit
   with a low parapet. EAT.S: the in-game gun's settings, in one place (the user's, 2026-11-26: generic first, the real figures later):
   when it opens fire, how fast it lays and reloads, how its rounds fly and how near the first one comes. */
var EAT = {
  /* the real figures (Hardcore), the game half as hard (figs: the hits-and-damage piece). Sources: References/Type 1 47mm; the
     Okinawa action reports (6th Marine Division, Tenth Army: two guns covering each approach, firing at close range, "accurate and
     deadly"); 12-20 rounds a minute */
  S: figs({
    open: [400, '='] /* m: it holds its fire until she is this near (the reports: usually inside 400 yards) */,
    arc: 0.7 /* rad each way of its facing that it can lay on without moving the trail */,
    lay: [4, '/'] /* s to lay the first round (a trained crew, the range known) */,
    rld: [4, '/'] /* s a round after that (15 a minute) */,
    mv: [830, '='] /* m/s, APHE */,
    err0: [0.004, '/'] /* rad: the first round's error (sited and ranged in: about 1.6 m at 400 m) */,
    errK: 0.5 /* each round after it halves the error ... */,
    errMin: [0.0012, '/'] /* ... down to this */,
    hp: 1 /* hits it takes (the 75's HE or AP: 1 each, a bullet 0.25): one 75 mm burst on it ends it */,
    sup: [4, '/'] /* s its crew keep their heads down after a near miss */,
  }),
  L: [],
  sh: [] /* its rounds in flight */,
  mesh: null,
};
/* the model: the gun facing +x on its wheels, the trail behind; the pit and the parapet round it */
function eatModel() {
  const { part, bx, cyl } = GX,
    OD = 0x4f5236 /* IJA olive drab */,
    DK = 0x2c2e24,
    TY = 0x1e1e1c,
    EA = 0x6e6045;
  const P = [];
  /* the shield: two plates with the barrel through them, its top bent back */
  P.push(part(bx(0.05, 0.95, 1.5), OD, 0.35, 0.95, 0));
  P.push(part(bx(0.05, 0.25, 1.5), OD, 0.31, 1.5, 0, 0, 0, 0.35)) /* the top plate, bent back toward the crew, overlapping the shield's top edge */;
  /* the cradle and the barrel (2.25 m), its muzzle brake-less tip */
  P.push(part(bx(1.0, 0.22, 0.22), DK, 0.25, 1.0, 0));
  P.push(part(cyl(0.045, 0.06, 2.25, 8), DK, 1.4, 1.02, 0, 0, 0, -Math.PI / 2));
  /* the wheels and the axle */
  for (const s of [-1, 1]) {
    P.push(part(cyl(0.38, 0.38, 0.16, 12), TY, 0.05, 0.38, s * 0.68, Math.PI / 2, 0, 0));
    P.push(part(cyl(0.18, 0.18, 0.18, 8), OD, 0.05, 0.38, s * 0.68, Math.PI / 2, 0, 0));
    /* the split trail, spread */
    P.push(part(bx(2.3, 0.12, 0.12), OD, -1.15, 0.3, s * 0.42, 0, s * 0.22, 0.08));
  }
  P.push(part(bx(0.15, 0.1, 1.5), DK, 0.05, 0.38, 0));
  /* the pit's parapet: low earth banks ahead and to the sides */
  P.push(part(bx(0.9, 0.55, 3.4), EA, 1.25, 0.27, 0));
  for (const s of [-1, 1]) P.push(part(bx(2.6, 0.45, 0.8), EA, -0.2, 0.22, s * 1.9));
  return GX.wx(P, 'ground') /* weathered as the vehicles: dust on the wheels and the trail */;
}
/* a gun at (x, z) facing yaw (the shared heading: 0 north, + left), its crew dug in */
function eatAdd(x, z, yaw) {
  const g = new THREE.Group(),
    m = new THREE.Mesh(new GX.Acc().add(eatModel(), GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  g.add(m);
  const y = BA.GH(x, z) - 0.35 /* in its pit */;
  g.position.set(x, y, z);
  g.rotation.y = yaw + Math.PI / 2 /* the model's +x to the heading */;
  scene.add(g);
  const t = { m: g, lit: null, c: g.position, r: 2.2, hp: EAT.S.hp, hp0: EAT.S.hp, type: 'gun', dead: false, s1: 1.6, col: 0x4f5236, kind: 'at', y0: y, side: 'jp' };
  T.push(t);
  const e = { g, t, yaw, p: new THREE.Vector3(x, y + 1.0, z), st: 'wait', tt: 0, n: 0, sup: 0, aim: yaw };
  EAT.L.push(e);
  return e;
}
function eatClear() {
  if (!EAT) return;
  for (const e of EAT.L) {
    scene.remove(e.g);
    const i = T.indexOf(e.t);
    if (i >= 0) T.splice(i, 1);
  }
  EAT.L.length = 0;
  for (const s of EAT.sh) if (s.spr) scene.remove(s.spr);
  EAT.sh.length = 0;
}
/* can it see her (or tp, another of ours: usTargets): the ground along the line between them */
function eatSees(e, tp) {
  const a = e.p,
    b = (tp || pos).clone().setY((tp || pos).y + 1.6),
    n = Math.ceil(a.distanceTo(b) / 8);
  for (let i = 1; i < n; i++) {
    const f = i / n,
      x = a.x + (b.x - a.x) * f,
      z = a.z + (b.z - a.z) * f;
    if (BA.GH(x, z) > a.y + (b.y - a.y) * f + 0.3) return false;
  }
  return true;
}
const wrapA = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
/* each frame: each gun waits, lays, fires; the rounds fly */
function eatStep(dt) {
  const S = EAT.S,
    US = usTargets();
  for (const e of EAT.L) {
    if (e.t.dead) {
      e.st = 'dead';
      continue;
    }
    e.sup = Math.max(0, e.sup - dt);
    /* the nearest of ours it can see in its arc and inside its opening range: her, one of the platoon, the M32 */
    let best = null;
    for (const u of US) {
      const d = u.p.distanceTo(e.p),
        brg = Math.atan2(-(u.p.x - e.p.x), -(u.p.z - e.p.z));
      if (d < S.open && Math.abs(wrapA(brg - e.yaw)) < S.arc && (!best || d < best.d) && eatSees(e, u.p)) best = { u, d, brg };
    }
    if (!best || e.sup > 0) {
      e.tt = Math.max(0, e.tt - dt * 0.5);
      continue;
    }
    if (e.u !== best.u.name) (e.u = best.u.name), (e.n = 0), (e.tt = 0) /* a new target: laid afresh */;
    e.aim = best.brg;
    e.g.rotation.y = e.aim + Math.PI / 2;
    e.tt += dt;
    if (e.tt < (e.n ? S.rld : S.lay)) continue;
    e.tt = 0;
    eatFire(e, best.d, best.u);
  }
  /* the rounds */
  for (const s of EAT.sh) {
    const a = s.p.clone();
    s.v.y -= 9.81 * dt;
    s.p.addScaledVector(s.v, dt);
    s.t += dt;
    if (s.spr) s.spr.position.copy(s.p);
    /* her box, or one of the others' (usOn), each in its own frame */
    let hit = null,
      who = null;
    for (let k = 1; k <= 6 && !hit; k++) {
      const P = a.clone().lerp(s.p, k / 6);
      for (const u of US) if (u.p.distanceTo(P) < 4 && usOn(u, P)) (hit = P), (who = u);
      if (hit) break;
      else if (P.y < BA.GH(P.x, P.z)) (s.gone = true), fxAdd(P.clone(), 0x8a7a60, 1.2, 6, 1.5, 1.2, false);
      if (s.gone) break;
    }
    if (hit) {
      s.gone = true;
      spark(hit.clone());
      usHit(who, hit, s.v.clone(), s.kind || 'at', s.r);
    }
    if (s.t > 6) s.gone = true;
    if (s.gone && s.spr) scene.remove(s.spr);
  }
  EAT.sh = EAT.sh.filter((s) => !s.gone);
}
function eatFire(e, d, u) {
  const S = EAT.S,
    mz = e.p.clone().add(new THREE.Vector3(-Math.sin(e.aim), 0.05, -Math.cos(e.aim)).multiplyScalar(2.3));
  eatShoot(mz, d, Math.max(S.errMin, S.err0 * Math.pow(S.errK, e.n)), 'at', S.mv, u);
  e.n++;
}
/* a round from mz at her (d away), with its error (rad), its kind (for tdHit) and muzzle speed: the anti-tank in-game guns' and the
   enemy tanks' (ETK) */
function eatShoot(mz, d, err, kind, mv, u) {
  u = u || { p: pos, h: TANK.hdg, v: DRV.v };
  const tgt = u.p.clone().setY(u.p.y + 1.4),
    tf = d / mv;
  /* lead the target by its speed over the flight */
  tgt.x += -Math.sin(u.h) * u.v * tf;
  tgt.z += -Math.cos(u.h) * u.v * tf;
  const dir = tgt.clone().sub(mz).normalize();
  dir.y += (9.81 * tf) / 2 / mv /* the drop over the flight */;
  dir.x += (Math.random() - 0.5) * 2 * err;
  dir.y += (Math.random() - 0.5) * 2 * err;
  dir.z += (Math.random() - 0.5) * 2 * err;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd090, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  spr.scale.set(0.6, 0.6, 1);
  scene.add(spr);
  EAT.sh.push({ p: mz.clone(), v: dir.normalize().multiplyScalar(mv), t: 0, r: d, spr, kind });
  /* the flash and the dust it raises: what the crew see */
  fxAdd(mz.clone(), 0xffc070, 0.8, 3, 0.15, 3, true);
  for (let i = 0; i < 4; i++) fxAdd(mz.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0.3, (Math.random() - 0.5) * 4)), 0xa8956a, 2, 9, 4, 0.5, false);
  SND.boom(mz, 0.8);
}
/* a round or a burst of the tank's striking near a gun: its crew duck */
function eatNear(p) {
  if (!EAT) return;
  for (const e of EAT.L) if (!e.t.dead && e.p.distanceTo(p) < 7) e.sup = EAT.S.sup;
}
