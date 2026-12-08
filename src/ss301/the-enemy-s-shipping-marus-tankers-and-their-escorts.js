/* =====================================================================================================================
   THE ENEMY'S SHIPPING (R2-R3, PLAN_Roncador_SS-301 8): the ships a submarine hunts, under way across the strait. Each is the
   world's own model (MODELS: the Type 2A cargo ship, the Type 2TL tanker, the Ukuru-class kaibokan, with their distant forms) and a
   target in T like every other vehicle (VEH.add), so every weapon in the world strikes it and it sinks by the world's rules: hit
   points 1.6 a metre of her length (a Type 2A 219: two Mk 14 hits, sometimes one; a Ukuru 125: one).
   SHIPPING.make(id, o): o { x, z, yw (her heading, bow along (cos yw, 0, -sin yw)), v m/s, kind 'cargo' | 'tanker' | 'escort', zig:
   a zigzag plan [[offset rad, seconds], ...] round her base course (War Instructions 702-707), name }. SHIPPING.step(dt) moves them;
   SHIPPING.clear() takes them away (a new mission).
   ===================================================================================================================== */
const SHIPPING = (() => {
  const L = [],
    G = {};
  const geo = (id) => G[id] || (G[id] = new GX.Acc().add(MODELS.get(id)).geometry());
  const LEN = { 'jp-type2a': 137, 'jp-type2tl': 153.5, 'jp-ukuru': 78, 'jp-tug': 30 };
  /* the zigzag plans: legs off the base course, as the convoys' plans in the War Instructions (changes of 20 to 40 degrees every few
     minutes; the base course made good) */
  const ZIG = {
    none: [[0, 1e9]],
    A: [[0.35, 300], [-0.35, 300]],
    B: [[0.52, 240], [0, 180], [-0.35, 300], [0.17, 240], [-0.52, 240]],
  };
  const make = (id, o) => {
    const m = new THREE.Mesh(geo(id), new THREE.MeshLambertMaterial({ vertexColors: true }));
    const len = LEN[id] || 100;
    GX.far(m, Math.max(0.3, len / 120));
    m.position.set(o.x, coastSea(), o.z);
    m.rotation.y = o.yw;
    m.matrixAutoUpdate = true;
    const wk = shipWakeMesh(len / 78, 0.1);
    wk.userData.wake = true;
    m.add(wk);
    scene.add(m);
    const s = { id, m, wk, len, kind: o.kind || 'cargo', name: o.name || 'MARU', yw: o.yw, c0: o.yw, v: o.v || 0, v0: o.v || 0, zig: ZIG[o.zig || 'none'], zi: 0, zt: (o.zt || 0) % 1e9, alert: 0 };
    s.t = VEH.add(m, s, () => ({ type: 'ship', kind: s.kind === 'escort' ? 'escort' : 'cargo', rk: s.kind === 'escort' ? 'escort' : 'cargo', side: 'jp', hp: len * 1.6, r: len * 0.3, esc: s.kind === 'escort', sub: true })) /* her length, not the box (the wake is in it) */;
    L.push(s);
    return s;
  };
  /* her course now: the base course and the zigzag leg, turning at about a degree a second */
  const step = (dt) => {
    for (const s of L) {
      if (!s.t || s.t.dead) {
        s.v = 0;
        continue;
      }
      if (!s.ai) {
        s.zt += dt;
        const leg = s.zig[s.zi % s.zig.length];
        if (s.zt > leg[1]) (s.zt = 0), s.zi++;
        s.want = s.c0 + s.zig[s.zi % s.zig.length][0];
      }
      let e = s.want - s.yw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      s.yw += Math.max(-dt * 0.018, Math.min(dt * 0.018, e)) * (s.kind === 'escort' ? 2.5 : 1);
      s.m.position.x += Math.cos(s.yw) * s.v * dt;
      s.m.position.z -= Math.sin(s.yw) * s.v * dt;
      s.m.position.y = coastSea() + Math.sin(performance.now() / 1700 + s.len) * 0.15;
      s.m.rotation.y = s.yw;
      s.wk.visible = s.v > 0.5 && s.m.visible !== false;
    }
  };
  const clear = () => {
    for (const s of L) {
      scene.remove(s.m);
      const i = T.indexOf(s.t);
      if (i >= 0) T.splice(i, 1);
    }
    L.length = 0;
  };
  return { L, make, step, clear, LEN };
})();
