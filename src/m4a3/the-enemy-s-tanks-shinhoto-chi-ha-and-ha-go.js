/* THE ENEMY'S TANKS: the Type 97 Shinhoto Chi-Ha and the Type 95 Ha-Go (PLAN_M4A3_Sherman_Tank 9; T5). Dug in as pillboxes (only the
   turret above the ground) or a counterattack of a few with infantry at dusk; the Chi-Ha's 47 mm is the anti-tank in-game gun's
   (EAT's rounds, kind 'at'), the Ha-Go's 37 mm the light one (kind 'gun37'). Each is a target (T); moving, it drives toward her until it
   is near enough to fire, then halts and fires.
   The Chi-Ha's model (References/Type 97 Shinhoto): 5.50 x 2.33 x 2.24 m; the riveted hull with its superstructure over the tracks,
   the new turret (faceted, offset to the right) with the long 47 mm (L48, 2.25 m), six road wheels a side on bell cranks. The Ha-Go is
   the shared model (MODELS 'jp-ha-go'). ETK.S: the settings in one place (game settings). */
var ETK = {
  /* the real figures (Hardcore), the game half as hard (figs). Both are thin-skinned (the Chi-Ha 25-50 mm, the Ha-Go 6-12 mm): one
     hit from the 75 ends either. The Chi-Ha's 47 mm (kind 'chiha47', 810 m/s); the Ha-Go's 37 mm Type 98 (kind 'hago37', 700 m/s),
     loaded and fired by its commander alone, slower */
  S: figs({
    chiha: { hp: 1, kind: 'chiha47', mv: [810, '='], open: [600, '='], lay: [5, '/'], rld: [6, '/'], speed: 4, stand: 450, h: 2.24 },
    hago: { hp: 1, kind: 'hago37', mv: [700, '='], open: [500, '='], lay: [5, '/'], rld: [7, '/'], speed: 5, stand: 350, h: 2.28 },
    err0: [0.005, '/'],
    errK: 0.55,
    errMin: [0.0015, '/'],
  }),
  L: [],
};
function etkChiHaModel() {
  const { part, bx, cyl } = GX,
    c = 0x6b6a45,
    dk = 0x2b2b26,
    Z = Math.PI / 2;
  const P = [
    GX.ext([[-2.75, 0.55], [2.2, 0.55], [2.75, 0.95], [2.6, 1.25], [1.6, 1.4], [1.3, 1.7], [-2.2, 1.7], [-2.75, 1.45]], 2.0, c) /* the hull and the superstructure */,
    part(bx(0.45, 0.3, 0.6), c, 1.35, 1.82, -0.45) /* the driver's plate */,
    part(bx(1.3, 0.04, 1.6), 0x3a3a30, -1.55, 1.72, 0) /* the engine deck */,
  ];
  /* the new turret, faceted, offset to the right, the 47 mm in its mantlet */
  const tz = 0.25;
  P.push(
    part(cyl(0.72, 0.85, 0.55, 8), c, 0.1, 1.98, tz),
    part(bx(0.9, 0.5, 1.0), c, -0.55, 1.98, tz) /* the bustle */,
    part(cyl(0.22, 0.25, 0.2, 10), c, -0.2, 2.35, tz - 0.25) /* the commander's cupola */,
    part(bx(0.25, 0.35, 0.4), c, 0.85, 2.0, tz),
    part(cyl(0.05, 0.065, 2.25, 8), dk, 2.05, 2.02, tz, 0, 0, -Z) /* the 47 mm, L48 */,
  );
  for (const s of [-1, 1]) {
    const z = s * 0.95;
    P.push(GX.ext([[-2.7, 0.5], [-2.4, 0.08], [2.1, 0.08], [2.65, 0.65], [2.5, 0.9], [-2.6, 0.85]], 0.36, 0x262622, z));
    for (let i = 0; i < 6; i++) P.push(...GX.tyre(-1.85 + i * 0.7, 0.32, z, 0.28, 0.34, dk, 0x3a3b33, 12));
    P.push(...GX.tyre(2.3, 0.62, z, 0.3, 0.34, 0x3a3b33, dk, 12), ...GX.tyre(-2.45, 0.55, z, 0.26, 0.34, 0x3a3b33, dk, 12));
    P.push(part(bx(5.0, 0.04, 0.38), c, -0.1, 1.08, z));
  }
  return GX.wx(P, 'ground') /* weathered as every vehicle */;
}
/* an enemy tank at (x, z), facing yaw; dug: in a pit, only the turret showing (a pillbox) */
function etkAdd(kind, x, z, yaw, dug) {
  const S = ETK.S[kind],
    parts = kind === 'chiha' ? etkChiHaModel() : MODELS.get('jp-ha-go'),
    g = new THREE.Group(),
    m = new THREE.Mesh(new GX.Acc().add(parts, GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  g.add(m);
  const y = BA.GH(x, z) - (dug ? 1.45 : 0);
  if (dug) {
    /* the pit's spoil, round it */
    const { part, bx } = GX,
      E = new THREE.Mesh(new GX.Acc().add([part(bx(1.2, 0.6, 3.8), 0x6e6045, 3.2, 1.5, 0), ...[-1, 1].map((s) => part(bx(6, 0.5, 1.0), 0x6e6045, 0, 1.45, s * 1.9))], GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    g.add(E);
  }
  g.position.set(x, y, z);
  g.rotation.y = yaw + Math.PI / 2;
  scene.add(g);
  const t = { m: g, lit: null, c: g.position, r: 2.6, hp: S.hp, hp0: S.hp, type: 'tank', dead: false, s1: S.h, col: 0x6b6a45, kind: 'tank', y0: y, side: 'jp', mov: !dug };
  T.push(t);
  const e = { kind, S, g, t, dug, yaw, tt: 0, n: 0, sup: 0 };
  ETK.L.push(e);
  return e;
}
function etkClear() {
  if (!ETK) return;
  for (const e of ETK.L) {
    scene.remove(e.g);
    const i = T.indexOf(e.t);
    if (i >= 0) T.splice(i, 1);
  }
  ETK.L.length = 0;
}
function etkStep(dt) {
  const US = usTargets();
  for (const e of ETK.L) {
    if (e.t.dead || !US.length) continue;
    e.sup = Math.max(0, e.sup - dt);
    /* the nearest of ours: her, one of the platoon, the M32 (usTargets) */
    const p = e.g.position;
    let u = US[0],
      d = 1e9;
    for (const c of US) {
      const k = Math.hypot(c.p.x - p.x, c.p.z - p.z);
      if (k < d) (d = k), (u = c);
    }
    const brg = Math.atan2(-(u.p.x - p.x), -(u.p.z - p.z));
    /* moving: toward her until it is near enough, then halt */
    if (!e.dug && d > e.S.stand) {
      const dy = wrapA(brg - e.yaw);
      e.yaw += Math.max(-0.4 * dt, Math.min(0.4 * dt, dy));
      p.x += -Math.sin(e.yaw) * e.S.speed * dt;
      p.z += -Math.cos(e.yaw) * e.S.speed * dt;
      p.y = BA.GH(p.x, p.z);
      e.g.rotation.y = e.yaw + Math.PI / 2;
      e.tt = 0;
      continue;
    }
    const mz = p.clone().setY(p.y + (e.dug ? e.S.h - 0.2 : e.S.h - 0.25)),
      eye = { p: mz };
    if (d > e.S.open || e.sup > 0 || !eatSees(eye, u.p)) {
      e.tt = Math.max(0, e.tt - dt * 0.5);
      continue;
    }
    e.yaw = brg;
    e.g.rotation.y = brg + Math.PI / 2 /* the turret and the hull together (a simplification) */;
    if ((e.tt += dt) < (e.n ? e.S.rld : e.S.lay)) continue;
    e.tt = 0;
    if (e.u !== u.name) (e.u = u.name), (e.n = 0) /* a new target: its first round wide again */;
    eatShoot(mz.clone().add(new THREE.Vector3(-Math.sin(brg), 0, -Math.cos(brg)).multiplyScalar(2.4)), d, Math.max(ETK.S.errMin, ETK.S.err0 * Math.pow(ETK.S.errK, e.n)), e.S.kind, e.S.mv, u);
    e.n++;
  }
}
/* rounds striking near an enemy tank make its crew button up and hold for a moment */
function etkNear(p) {
  if (!ETK) return;
  for (const e of ETK.L) if (!e.t.dead && e.g.position.distanceTo(p) < 6) e.sup = 3;
}
