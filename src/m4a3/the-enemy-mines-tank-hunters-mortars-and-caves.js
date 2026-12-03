/* THE ENEMY: MINES, TANK-HUNTERS, MORTARS AND CAVES (PLAN_M4A3_Sherman_Tank 9; T5). Huber (pp. 68-71): the tank-hunters waited for a
   tank parted from its infantry and rushed it with satchel charges; mines were laid in the gaps, on the roads and in old tread marks;
   the mortars fell on registered points; the caves' fire ports covered the approaches. The game settings in one place: EN5.S.
     mines         hidden; a track running over one sets it off: usually a thrown track (TDMG.R.charge)
     tank-hunters  men hiding near a gap: inside EN5.S.rush of her they run at her; one who reaches her sets his charge against the
                   track (a charge); the bow gun, the coax and the .50 cut them down (targets, T)
     mortars       on registered points: a tank that stays near one draws bombs after EN5.S.regT seconds, bursting round her
     caves         a mouth in a bank, its fire port a machine gun's: it fires on her (bullets: nothing gets through) while it can see her;
                   rounds and bursts striking near the port keep its gunners down; the 75's HE through the port knocks it out (a target) */
var EN5 = {
  /* the real figures (Hardcore), the game half as hard (figs). rush stays a plain value: the infantry piece sets it */
  S: figs({
    mineR: 0.7 /* m: a track this near a mine sets it off */,
    rush: 70 /* m: tank-hunters rush her inside this */,
    run: 5 /* m/s */,
    regT: [8, '/'] /* s she may stay near a registered point before the bombs come (the observer's call, the battery ready) */,
    regR: 45 /* m: near a registered point */,
    bombEvery: [3, '/'] /* s between bombs (a battery of four tubes) */,
    bombSpread: [20, '/'] /* m: their scatter round a registered point */,
    portR: 3.5 /* m: a round this near the fire port counts on it */,
    portSup: [5, '/'] /* s the port's gunners keep down after one */,
    caveRange: [600, '='] /* m: the port fires on her inside this */,
  }),
  mines: [],
  men: [],
  reg: [],
  caves: [],
  meshes: [],
};
function en5Clear() {
  if (!EN5) return;
  for (const m of EN5.meshes) scene.remove(m);
  for (const e of [...EN5.men, ...EN5.caves]) {
    const i = T.indexOf(e.t);
    if (i >= 0) T.splice(i, 1);
  }
  Object.assign(EN5, { mines: [], men: [], reg: [], caves: [], meshes: [] });
}
const en5Mesh = (parts, x, y, z, yaw) => {
  const m = new THREE.Mesh(new GX.Acc().add(parts, GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const g = new THREE.Group();
  g.add(m);
  g.position.set(x, y, z);
  g.rotation.y = (yaw || 0) + Math.PI / 2;
  scene.add(g);
  EN5.meshes.push(g);
  return g;
};
/* a mine (no mark on the ground) */
const en5Mine = (x, z) => EN5.mines.push({ x, z, gone: false });
/* a man of a tank-hunting squad, crouched at (x, z) */
function en5Man(x, z) {
  const { part, bx, sph } = GX,
    K = 0x7a6f4a,
    P = [part(bx(0.35, 0.7, 0.4), K, 0, 0.75, 0), part(bx(0.3, 0.45, 0.35), K, 0, 0.25, 0), part(sph(8), 0xc89a7a, 0, 1.22, 0, 0, 0, 0, 0.12, 0.13, 0.12), part(sph(8), 0x4a4f35, 0, 1.3, 0, 0, 0, 0, 0.15, 0.09, 0.15), part(bx(0.3, 0.25, 0.25), 0x5a5040, 0.25, 0.8, 0) /* the charge */];
  const y = BA.GH(x, z),
    g = en5Mesh(P, x, y, z, 0);
  const t = { m: g, lit: null, c: g.position, r: 0.6, hp: 0.25, hp0: 0.25, type: 'man', dead: false, s1: 1.3, col: 0x7a6f4a, kind: 'inf', y0: y, side: 'jp' };
  T.push(t);
  EN5.men.push({ g, t, st: 'hide' });
}
/* a registered point for the mortars */
const en5Reg = (x, z) => EN5.reg.push({ x, z, t: 0, bt: 0 });
/* a cave: a bank with a mouth and its fire port, facing yaw */
function en5Cave(x, z, yaw) {
  const { part, bx } = GX,
    EA = 0x7a6a4c,
    RK = 0x9a927e;
  const P = [
    part(bx(8, 4.5, 14), EA, -3.5, 2.25, 0) /* the bank */,
    part(bx(3, 2.8, 12), RK, 0.6, 1.4, 0, 0, 0, -0.5) /* its face, coral rock */,
    part(bx(0.4, 0.55, 1.5), 0x0b0b0a, 1.3, 1.35, 0) /* the fire port, dark */,
    part(bx(0.5, 1.9, 1.6), 0x0b0b0a, 1.1, 0.95, 3.5) /* the mouth beside it */,
  ];
  const y = BA.GH(x, z),
    g = en5Mesh(P, x, y, z, yaw);
  const port = new THREE.Vector3(x, y + 1.35, z).add(new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(1.3));
  const t = { m: g, lit: null, c: port, r: 1.5, hp: 1e3, hp0: 1e3 /* bullets do not knock it out: only HE through the port */, type: 'cave', dead: false, s1: 1.2, col: EA, kind: 'cave', y0: y, side: 'jp' };
  T.push(t);
  const c = { g, t, port, yaw, sup: 0, ft: 0, hits: 0 };
  EN5.caves.push(c);
  return c;
}
/* her two tracks' ends, in the world: [front left, rear left, front right, rear right] */
const en5Tracks = () => [
  [2.4, -1.05],
  [-2.4, -1.05],
  [2.4, 1.05],
  [-2.4, 1.05],
].map(([a, b]) => TANK.toW(new THREE.Vector3(a, 0, b)).add(pos));
function en5Step(dt) {
  const S = EN5.S;
  if (TDMG.out) return;
  /* mines: under a track (a segment along each side) */
  const tr = en5Tracks();
  for (const m of EN5.mines) {
    if (m.gone) continue;
    for (const [a, b] of [
      [tr[0], tr[1]],
      [tr[2], tr[3]],
    ]) {
      const dx = b.x - a.x,
        dz = b.z - a.z,
        f = Math.max(0, Math.min(1, ((m.x - a.x) * dx + (m.z - a.z) * dz) / (dx * dx + dz * dz))),
        d = Math.hypot(a.x + dx * f - m.x, a.z + dz * f - m.z);
      if (d < S.mineR) {
        m.gone = true;
        const p = new THREE.Vector3(m.x, BA.GH(m.x, m.z) + 0.3, m.z);
        explode(p.clone(), 4);
        fxAdd(p.clone(), 0x5a4a38, 3, 10, 2.5, 2, false);
        tdHit(p, new THREE.Vector3(0, 1, 0).add(pos.clone().sub(p).setY(0).normalize()), 'charge', 0);
        break;
      }
    }
  }
  /* tank-hunters */
  for (const e of EN5.men) {
    if (e.t.dead || e.st === 'done') continue;
    const d = Math.hypot(pos.x - e.g.position.x, pos.z - e.g.position.z);
    if (e.st === 'hide' && d < S.rush) (e.st = 'run'), iphSay('BOW GUNNER', 'MEN RUNNING AT US!');
    if (e.st !== 'run') continue;
    const k = Math.min(1, (S.run * dt) / Math.max(d, 0.01));
    e.g.position.x += (pos.x - e.g.position.x) * k;
    e.g.position.z += (pos.z - e.g.position.z) * k;
    e.g.position.y = BA.GH(e.g.position.x, e.g.position.z);
    e.g.rotation.y = Math.atan2(-(pos.x - e.g.position.x), -(pos.z - e.g.position.z)) + Math.PI / 2;
    if (d < 2.6) {
      e.st = 'done';
      e.t.dead = true;
      e.g.visible = false;
      const p = e.g.position.clone().setY(e.g.position.y + 0.5);
      explode(p.clone(), 5);
      tdHit(p, pos.clone().sub(p).setY(0).normalize(), 'charge', 0);
    }
  }
  /* mortars on the registered points */
  for (const r of EN5.reg) {
    const near = Math.hypot(pos.x - r.x, pos.z - r.z) < S.regR;
    r.t = near ? r.t + dt : 0;
    if (r.t < S.regT || (r.bt -= dt) > 0) continue;
    r.bt = S.bombEvery * (0.6 + Math.random() * 0.8);
    const a = Math.random() * Math.PI * 2,
      rr = Math.random() * S.bombSpread,
      x = pos.x + Math.cos(a) * rr,
      z = pos.z + Math.sin(a) * rr,
      p = new THREE.Vector3(x, BA.GH(x, z) + 0.2, z);
    explode(p.clone(), 3);
    fxAdd(p.clone(), 0x5a4a38, 2, 8, 2, 1.6, false);
    if (rr < 3) tdHit(p.clone().setY(pos.y + 2.5), new THREE.Vector3(0, -1, 0), 'mortar', 0);
  }
  /* the caves' fire ports */
  for (const c of EN5.caves) {
    c.sup = Math.max(0, c.sup - dt);
    if (c.t.dead || c.sup > 0) continue;
    const d = c.port.distanceTo(pos);
    if (d > S.caveRange) continue;
    if ((c.ft += dt) < 0.15) continue;
    c.ft = 0;
    /* a burst toward her: tracers, and the bullets ringing on her */
    if (Math.random() < 0.35) fxAdd(c.port.clone(), 0xffc060, 0.3, 1.2, 0.08, 4, true);
    if (Math.random() < 0.25) tdHit(pos.clone().setY(pos.y + 1.5), pos.clone().sub(c.port).normalize(), 'bullet', d);
  }
}
/* a round or a burst of the tank's striking: near a fire port, its gunners duck (counted for the drills) */
function en5Near(p, R) {
  if (!EN5) return;
  for (const c of EN5.caves)
    if (!c.t.dead && c.port.distanceTo(p) < EN5.S.portR) {
      c.sup = EN5.S.portSup;
      c.hits++;
      if (R && R.he && c.port.distanceTo(p) < 1.6) damage(c.t, 1e3) /* HE through the port */;
    }
}
