/* THE PLATOON: THE OTHER FOUR SHERMANS (PLAN_M4A3_Sherman_Tank 12; the user's item 4). She is SIX-FOUR, one of a platoon of five M4A3s;
   the other four (SIX-ONE, SIX-TWO, SIX-THREE, SIX-FIVE) go with her in the missions, in the formation the commander orders on the
   radio (G three times: WEDGE, LINE, COLUMN, HALT, and FIRE AT WILL / HOLD FIRE).
     Their model is hers (MODELS 'us-m4a3', the one builder). Each drives to its place in the formation, in her frame (wedge: two 30 m
     back and 35 m out, two 60 m back and 70 m out), up to 11.5 m/s on the ground's own speed (a road fast, a paddy at a crawl, as she is), keeping
     12 m from the others and from her; at a halt it holds where it is.
     Firing: each picks the nearest enemy (side 'jp') it can see within 1,200 m (an enemy tank with AP, anything else with HE), lays for 4 to 6 s
     (a short halt for the last of it, unless it has fallen 40 m behind its place) and fires a real round: it flies and strikes through the 75's own rounds (G75.shells,
     g75Impact), so what it kills counts for the mission's goals as hers do. About one round in eight seconds; the first wide,
     closer after.
     The enemy's guns and tanks lay on the nearest of ours they can see (usTargets: the hits-and-damage piece): one of these can be
     knocked out; it stands, smoking or burning. The coral walls and the buildings stop them as they stop her (aiWay). */
/* var, not const: the game's reset runs once as the page loads, before this piece is read */
var PLT = {
  L: [],
  form: 'wedge',
  fire: true,
  F: {
    /* [metres ahead (- behind), metres to her right (- left)] for SIX-ONE, SIX-TWO, SIX-THREE, SIX-FIVE */
    wedge: [
      [-30, -35],
      [-30, 35],
      [-60, -70],
      [-60, 70],
    ],
    line: [
      [0, -40],
      [0, 40],
      [0, -80],
      [0, 80],
    ],
    column: [
      [-35, 0],
      [-70, 0],
      [-105, 0],
      [-140, 0],
    ],
  },
  NAMES: ['SIX-ONE', 'SIX-TWO', 'SIX-THREE', 'SIX-FIVE'],
  /* their gunnery (the user's, 2026-12-03: too strong, they won mission 2 alone): they open at 800 m, lay 6-10 s, a round in about 12 s,
     the first wide (8 mrad) */
  S: { vmax: 11.5 /* the AI driver's fast (CMD_SPD) */, turn: 0.35, sep: 12, reach: 800, lay: [6, 10], rld: 12, err0: 0.008, errMin: 0.002 },
};
/* WALLS: the coral walls, buildings and other fixed solids stop them as they stop her (PHYS.blocked: the tank's box, 2 m ahead,
   turned to its heading). aiFree: is the way ahead clear; aiWay: the heading to take toward hw, hw itself if it is clear, else the
   nearest clear one either side of it (up to 90 deg), else null (it stands). One already inside a wall is let out */
function aiFree(x, z, h, a) {
  const cx = x - Math.sin(h) * (a == null ? 2 : a),
    cz = z - Math.cos(h) * (a == null ? 2 : a);
  return !PHYS.blocked(cx, BA.GH(cx, cz) + 1.25, cz, h + Math.PI / 2, 3.0, 0.85, 1.3);
}
function aiWay(x, z, h, hw) {
  if (!aiFree(x, z, h, 0)) return hw;
  for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) if (aiFree(x, z, hw + o)) return hw + o;
  return null;
}
/* her frame: forward and right on the ground for heading h */
const pltF = (h) => [-Math.sin(h), -Math.cos(h)];
const pltR = (h) => [Math.cos(h), -Math.sin(h)];
/* the platoon formed up round her (a mission's start) */
function pltSpawn() {
  pltClear();
  const parts = MODELS.get('us-m4a3'),
    geo = new GX.Acc().add(parts, GX.xf(0, 0, 0, 0)).geometry(),
    mat = new THREE.MeshLambertMaterial({ vertexColors: true }),
    [fx, fz] = pltF(TANK.hdg),
    [rx, rz] = pltR(TANK.hdg);
  PLT.form = 'wedge';
  PLT.fire = true;
  PLT.F.wedge.forEach(([a, b], i) => {
    let x = pos.x + fx * a + rx * b,
      z = pos.z + fz * a + rz * b;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mat));
    g.position.set(x, BA.GH(x, z), z);
    scene.add(g);
    PLT.L.push({ name: PLT.NAMES[i], g, x, z, h: TANK.hdg, v: 0, i, tgt: null, lay: 0, layT: 0, rld: 2 + i * 2, n: 0, hold: null });
  });
  pltPose();
}
function pltClear() {
  if (!PLT) return;
  for (const e of PLT.L) scene.remove(e.g);
  PLT.L.length = 0;
}
/* the ground's own speed for a tank there: a paddy holds her to a crawl (the drive train's 1st gear), a road lets her run */
function pltVmax(x, z) {
  const k = BA.inArea(x, z) ? BA.kind(x, z) : -1;
  return k === BA.K.paddy ? 1.2 : k === BA.K.road ? 11 : PLT.S.vmax * (1 - 0.35 * (DRV.wet || 0)) /* off the road, slower in the wet */;
}
/* can a gun at a (its muzzle) see b: the ground never above the line between them */
function pltSees(a, b) {
  const n = Math.ceil(a.distanceTo(b) / 8);
  for (let i = 1; i < n; i++) {
    const f = i / n,
      x = a.x + (b.x - a.x) * f,
      z = a.z + (b.z - a.z) * f;
    if (BA.GH(x, z) > a.y + (b.y - a.y) * f + 0.3) return false;
  }
  return true;
}
/* the elevation that puts a round of R from p onto q (through the air, as the 75's rounds fly): bisection on a quick flight */
function pltElev(R, p, q) {
  const d = Math.hypot(q.x - p.x, q.z - p.z),
    dy = q.y - p.y;
  const drop = (el) => {
    let x = 0,
      y = 0,
      vx = R.mv * Math.cos(el),
      vy = R.mv * Math.sin(el);
    const h = 0.02;
    for (let t = 0; t < 12 && x < d; t += h) {
      const v = Math.hypot(vx, vy),
        k = 1 - R.k * v * h;
      vx *= k;
      vy = vy * k - 9.81 * h;
      x += vx * h;
      y += vy * h;
    }
    return y - dy;
  };
  let lo = -0.2,
    hi = 0.35;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (drop(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
/* the nearest enemy a tank can see */
function pltPick(e, mz) {
  let best = null,
    bd = PLT.S.reach;
  for (const t of T) {
    if (t.dead || t.side !== 'jp' || t.type === 'ship' || !t.c) continue /* the enemy's only: never the island's other people or vehicles */;
    const d = Math.hypot(t.c.x - e.x, t.c.z - e.z);
    if (d >= bd) continue;
    if (!pltSees(mz, V_().set(t.c.x, t.c.y + Math.min(1.2, (t.s1 || 2) * 0.5), t.c.z))) continue;
    best = t;
    bd = d;
  }
  return best;
}
/* each frame: drive to the place in the formation, lay, fire */
function pltStep(dt) {
  if (!PLT || !PLT.L.length || TDMG.out) return;
  const S = PLT.S,
    [fx, fz] = pltF(TANK.hdg),
    [rx, rz] = pltR(TANK.hdg),
    F = PLT.F[PLT.form];
  for (const e of PLT.L) {
    /* knocked out (usHit): it stands where it was hit, smoking */
    if (e.dead) {
      usSmoke(e, dt);
      continue;
    }
    /* where it should be */
    let tx, tz;
    if (PLT.form === 'halt') {
      e.hold = e.hold || [e.x, e.z];
      [tx, tz] = e.hold;
    } else {
      e.hold = null;
      const [a, b] = F[e.i];
      tx = pos.x + fx * a + rx * b;
      tz = pos.z + fz * a + rz * b;
    }
    let dx = tx - e.x,
      dz = tz - e.z;
    /* keep clear of her and of the others */
    const near = [[pos.x, pos.z], ...PLT.L.filter((o) => o !== e).map((o) => [o.x, o.z])];
    for (const [ox, oz] of near) {
      const ax = e.x - ox,
        az = e.z - oz,
        r = Math.hypot(ax, az);
      if (r < S.sep && r > 0.01) (dx += (ax / r) * (S.sep - r) * 3), (dz += (az / r) * (S.sep - r) * 3);
    }
    const dist = Math.hypot(dx, dz);
    /* the speed it wants: up to its place, matched to hers once there; a short halt to fire */
    let want = dist > 3 ? Math.min(pltVmax(e.x, e.z) * (dist > 30 ? 1.25 : 1) /* fallen behind: it catches up */, dist * 0.25 + Math.abs(DRV.v)) : Math.abs(DRV.v) * 0.9;
    if (e.tgt && e.layT > 0 && e.layT < 1.5 && dist < 40) want = 0 /* a short halt to fire, unless it has fallen behind */;
    /* the heading: toward its place while it is off it, else hers (a turn needs her moving: the controlled differential); a wall or
       a building ahead (aiWay): the nearest way round it either side, slowly, or it stands */
    let hw = dist > 6 ? Math.atan2(-dx, -dz) : TANK.hdg;
    if (want > 0.3) {
      const w = aiWay(e.x, e.z, e.h, hw);
      if (w === null) want = 0;
      else if (w !== hw) (hw = w), (want = Math.min(want, 2));
    }
    e.v += Math.max(-2 * dt, Math.min(1 * dt, want - e.v));
    const dh = wrapA(hw - e.h);
    e.h += Math.max(-S.turn * dt, Math.min(S.turn * dt, dh)) * Math.min(1, 0.3 + e.v / 3);
    /* backing is not wanted: one well behind its place turns to it rather than reversing */
    const go = Math.abs(dh) > 1.6 ? e.v * 0.3 : e.v;
    e.x += -Math.sin(e.h) * go * dt;
    e.z += -Math.cos(e.h) * go * dt;
    /* the gun */
    e.rld = Math.max(0, e.rld - dt);
    if (!PLT.fire) {
      e.tgt = null;
      continue;
    }
    const mz = V_().set(e.x, BA.GH(e.x, e.z) + 2.4, e.z);
    if (!e.tgt || e.tgt.dead) {
      e.tgt = e.rld > 0 ? null : pltPick(e, mz);
      if (e.tgt) (e.lay = S.lay[0] + Math.random() * (S.lay[1] - S.lay[0])), (e.layT = e.lay), (e.n = 0);
      continue;
    }
    e.layT -= dt;
    if (e.layT > 0) continue;
    const t = e.tgt,
      q = V_().set(t.c.x, t.c.y + Math.min(1.2, (t.s1 || 2) * 0.5), t.c.z);
    if (q.distanceTo(mz) > S.reach * 1.1 || !pltSees(mz, q)) {
      e.tgt = null;
      continue;
    }
    pltFire(e, mz, q, typeof ETK !== 'undefined' && ETK.L.some((k) => k.t === t) ? 'AP' : 'HE');
    e.n++;
    e.rld = S.rld * (0.8 + Math.random() * 0.4);
    e.layT = e.rld;
    e.lay = e.rld;
  }
  pltPose();
}
/* a round from one of them, through the 75's own flight and strike */
function pltFire(e, mz, q, id) {
  const R = G75.R[id],
    S = PLT.S,
    err = Math.max(S.errMin, S.err0 * Math.pow(0.6, e.n)),
    gs = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4,
    az = Math.atan2(q.x - mz.x, q.z - mz.z) + gs() * err,
    el = pltElev(R, mz, q) + gs() * err,
    d = V_().set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)),
    p = mz.clone().addScaledVector(d, 3);
  G75.shells.push({ id, R, p, v: d.clone().multiplyScalar(R.mv), t: 0, spr: null, plt: e.name });
  fxAdd(p.clone().addScaledVector(d, 1.2), 0xffc070, 1.4, 4.5, 0.12, 0, true);
  fxAdd(p.clone().addScaledVector(d, 3), 0x9a8a70, 2, 7, 1.4, 1.5, false);
  SND.boom(p, 1.6);
}
/* on the ground: each one's height and its lean, from the ground under its ends and sides */
function pltPose() {
  for (const e of PLT.L) {
    const [fx, fz] = pltF(e.h),
      [rx, rz] = pltR(e.h),
      g = (a, b) => BA.GH(e.x + fx * a + rx * b, e.z + fz * a + rz * b),
      y = (g(2.5, -1.2) + g(2.5, 1.2) + g(-2.5, -1.2) + g(-2.5, 1.2)) / 4;
    e.g.position.set(e.x, y, e.z);
    e.g.rotation.set(0, 0, 0);
    e.g.rotation.order = 'YXZ';
    e.g.rotation.y = e.h + Math.PI / 2;
    e.g.rotation.z = Math.atan2(g(2.5, 0) - g(-2.5, 0), 5) /* the nose up or down (the model's nose is +x) */;
    e.g.rotation.x = -Math.atan2(g(0, 1.2) - g(0, -1.2), 2.4);
  }
}
/* the radio: the platoon's orders (the commander's third page) */
const pltOrder = (form, words, reply) => () => {
  if (TDMG.radio) return note('THE RADIO IS OUT');
  if (!PLT.L.length) return note('NO PLATOON WITH HER HERE');
  if (form) PLT.form = form;
  iphSay('COMMANDER', words, true);
  iphSay((PLT.L.find((e) => !e.dead) || PLT.L[0]).name, reply, true);
  CMD.last = 'RADIO - PLATOON';
};
CMD_ORD.push(
  ['RADIO - PLATOON WEDGE', pltOrder('wedge', 'SIX, THIS IS SIX-FOUR: WEDGE ON ME, OVER', 'WEDGE, WILCO, OUT')],
  ['RADIO - PLATOON LINE', pltOrder('line', 'SIX, THIS IS SIX-FOUR: LINE ON ME, OVER', 'LINE, WILCO, OUT')],
  ['RADIO - PLATOON COLUMN', pltOrder('column', 'SIX, THIS IS SIX-FOUR: COLUMN BEHIND ME, OVER', 'COLUMN, WILCO, OUT')],
  ['RADIO - PLATOON HALT', pltOrder('halt', 'SIX, THIS IS SIX-FOUR: HALT WHERE YOU ARE, OVER', 'HALTING, OUT')],
  [
    'RADIO - PLATOON FIRE AT WILL / HOLD FIRE',
    () => {
      if (TDMG.radio) return note('THE RADIO IS OUT');
      if (!PLT.L.length) return note('NO PLATOON WITH HER HERE');
      PLT.fire = !PLT.fire;
      iphSay('COMMANDER', PLT.fire ? 'SIX, THIS IS SIX-FOUR: FIRE AT WILL, OVER' : 'SIX, THIS IS SIX-FOUR: HOLD YOUR FIRE, OVER', true);
      iphSay((PLT.L.find((e) => !e.dead) || PLT.L[0]).name, PLT.fire ? 'FIRING AT WILL, OUT' : 'HOLDING FIRE, OUT', true);
      CMD.last = 'RADIO - PLATOON';
    },
  ],
);
