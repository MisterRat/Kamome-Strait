/* =====================================================================================================================
   MINES (PLAN_Roncador_SS-301 10.2, Current Doctrine III.6): the enemy's defensive field off Port Ugaki, and her own minelaying.
   THE ENEMY'S FIELD: moored contact mines across the approach to Port Ugaki, 1.5 to 2.3 km out from the entrance, in three staggered
   rows about 150 m apart, set 3 to 12 m below the surface (against ships: a surfaced boat, or her conning tower at periscope depth),
   with a few set deep (25 m, against submarines). The swept channel the enemy's own ships use runs straight out from the entrance, 200 m
   either side. A mine she touches (within 4.5 m of her length, between her keel and the top of her shears) explodes against her: a
   fleet boat seldom lived through it. Laid only when a mission takes her off Port Ugaki (minelaying, reconnaissance, the landing party).
   HER MINES: Mk 12 ground mines (magnetic, 1,100 lb charge), two to a tube; laid from the after torpedo room (station 7, again for the
   after room: F lays one, 20 s between mines while the next is rammed). They lie on the bottom and arm after 2 minutes; a ship passing
   within 25 m over one sets it off. The doctrine: lay in 100 to 150 ft of water, along the planned line, at irregular intervals (150 to
   450 yards), slow (4 knots or less), submerged, at night, and get clear unseen.
   THE MINELAYING MISSION: night, 9 km off Port Ugaki; the operation order gives the field's line (across the approach, outside the
   enemy's own field); a patrol boat works the approach. Twelve mines. Graded on each mine (the water's depth, on the line, her speed,
   submerged) and the spacing; the debrief credits the field with what such a field sank.
   ===================================================================================================================== */
const SMINE = { E: [], L: [], left: 0, lastT: -99, line: null, eMesh: null, lMesh: null, on: false, booms: 0 };
const smineUgaki = () => FS.nav.find((s) => s.id === 'navjp');
/* a contact mine: a sphere with its horns, as one geometry (drawn many times: an instanced mesh) */
function smineGeo() {
  const a = new GX.Acc(),
    P = [GX.part(new THREE.SphereGeometry(0.55, 10, 8), 0x23272a, 0, 0, 0)];
  for (const [x, y, z] of [[0, 1, 0], [0.8, 0.5, 0], [-0.8, 0.5, 0], [0, 0.5, 0.8], [0, 0.5, -0.8]]) P.push(GX.part(GX.cyl(0.05, 0.07, 0.3, 6), 0x1b1d1f, x * 0.6, y * 0.6, z * 0.6, z * 1.2, 0, -x * 1.2));
  a.add(P);
  return a.geometry();
}
function smineMesh(n) {
  const m = new THREE.InstancedMesh(smineGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), n);
  m.count = 0;
  scene.add(m);
  return m;
}
function smineReset() {
  SMINE.E.length = SMINE.L.length = 0;
  Object.assign(SMINE, { left: 0, lastT: -99, line: null, on: false, booms: 0 });
  if (SMINE.eMesh) SMINE.eMesh.count = 0;
  if (SMINE.lMesh) SMINE.lMesh.count = 0;
}
/* the enemy's field off Port Ugaki */
function smineField() {
  const U = smineUgaki();
  if (!U || SMINE.E.length) return;
  if (!SMINE.eMesh) SMINE.eMesh = smineMesh(160);
  for (let row = 0; row < 3; row++)
    for (let u = -2600 + row * 50; u <= 2600; u += 150) {
      if (Math.abs(u) < 200) continue /* the swept channel */;
      const d = 1500 + row * 400 + (Math.random() - 0.5) * 60,
        [x, z] = U.w(u + (Math.random() - 0.5) * 40, d),
        wd = OCEAN.depthAt(x, z);
      if (wd < 8) continue;
      SMINE.E.push({ x, z, y: OCEAN.Y - (Math.random() < 0.15 ? Math.min(25, wd - 2) : 3 + Math.random() * 9), dead: false });
    }
  smineDraw();
}
function smineDraw() {
  const M = new THREE.Matrix4();
  if (SMINE.eMesh) {
    let i = 0;
    for (const e of SMINE.E) if (!e.dead) SMINE.eMesh.setMatrixAt(i++, M.makeTranslation(e.x, e.y, e.z));
    SMINE.eMesh.count = i;
    SMINE.eMesh.instanceMatrix.needsUpdate = true;
  }
  if (SMINE.lMesh) {
    let i = 0;
    for (const e of SMINE.L) if (!e.dead) SMINE.lMesh.setMatrixAt(i++, M.makeTranslation(e.x, e.y + 0.5, e.z));
    SMINE.lMesh.count = i;
    SMINE.lMesh.instanceMatrix.needsUpdate = true;
  }
}
/* a mine's distance from her hull: along her length (95 m) and across it */
function smineHull(x, y, z) {
  const f = subFwd(new THREE.Vector3()),
    dx = x - pos.x,
    dz = z - pos.z,
    al = dx * f.x + dz * f.z,
    ac = Math.abs(dx * -f.z + dz * f.x),
    keel = OCEAN.Y - (SUBP.d + SUBP.DRAUGHT);
  if (Math.abs(al) > 48 || y < keel - 0.5 || y > keel + 16 /* her keel to the top of her shears */) return 1e9;
  return ac;
}
function smineStep(h) {
  /* the enemy's field against her */
  let near = 1e9;
  for (const e of SMINE.E) {
    if (e.dead || Math.abs(e.x - pos.x) > 60 || Math.abs(e.z - pos.z) > 60) continue;
    const r = smineHull(e.x, e.y, e.z);
    near = Math.min(near, r);
    if (r < 4.5) {
      e.dead = true;
      smineDraw();
      fxAdd(new THREE.Vector3(e.x, OCEAN.Y + 4, e.z), 0xe9eef0, 6, 30, 3, 12, false);
      if (typeof SND !== 'undefined' && SND.boom) SND.boom(new THREE.Vector3(e.x, OCEAN.Y, e.z), 6);
      SUBP.dmg = Math.min(1, SUBP.dmg + (FM.on ? 0.75 : 0.45));
      DMGI.leak = Math.max(DMGI.leak, FM.on ? 1100 : 600);
      SUBP.shake = 2;
      subSay('MINE! A MINE HAS GONE OFF AGAINST THE HULL! FLOODING FORWARD!', 'DAMAGE CONTROL');
      if (typeof subLog === 'function') subLog('Struck a mine off Port Ugaki.');
    }
  }
  /* the sound gear (the QLA's bell tones, as the 1945 boats had): a mine close by sings out */
  if (near < 40 && (SMINE.qlaT = (SMINE.qlaT || 0) - h) <= 0) (SMINE.qlaT = 6), subSay('FM SONAR: A MINE CLOSE ABOARD, ' + Math.round(near / 0.9144) + ' YARDS. COME AWAY FROM IT', 'SOUND');
  /* her own mines: armed after two minutes, a ship passing over one sets it off */
  for (const m of SMINE.L) {
    if (m.dead || (m.armT -= h) > 0) continue;
    for (const s of SHIPPING.L) {
      if (!s.t || s.t.dead || Math.hypot(s.m.position.x - m.x, s.m.position.z - m.z) > 25) continue;
      m.dead = true;
      smineDraw();
      fxAdd(new THREE.Vector3(m.x, OCEAN.Y + 5, m.z), 0xe9eef0, 10, 40, 4, 14, false);
      s.t.hp -= 200;
      SMINE.booms++;
      if (s.t.hp <= 0 && !s.t.dead) killT(s.t), subSunk(s);
      subSay('A HEAVY EXPLOSION FROM THE FIELD: ONE OF OUR MINES HAS GOT A SHIP', 'SOUND');
      break;
    }
  }
}
/* lay a mine from the after room */
function smineLay() {
  if (SMINE.left <= 0) return note('NO MINES LEFT');
  if (SUBP.t - SMINE.lastT < 20) return note('THE NEXT MINE IS BEING RAMMED HOME (' + Math.ceil(20 - (SUBP.t - SMINE.lastT)) + ' s)');
  const wd = OCEAN.depthAt(pos.x, pos.z),
    back = new THREE.Vector3();
  subFwd(back).multiplyScalar(-48);
  const x = pos.x + back.x,
    z = pos.z + back.z,
    kn = Math.abs(SUBP.u) / SUBP.KN,
    prev = SMINE.L[SMINE.L.length - 1],
    gap = prev ? Math.hypot(prev.x - x, prev.z - z) / 0.9144 : null,
    off = SMINE.line ? smineOff(x, z) / 0.9144 : 0;
  SMINE.L.push({ x, z, y: OCEAN.Y - wd, armT: 120, dead: false, ft: wd / 0.3048, kn, sub: SUBP.state !== 'surf', off, gap });
  SMINE.left--;
  SMINE.lastT = SUBP.t;
  if (!SMINE.lMesh) SMINE.lMesh = smineMesh(16);
  smineDraw();
  if (typeof SND !== 'undefined' && SND.boom) SND.boom(pos, 0.3);
  note('MINE ' + SMINE.L.length + ' AWAY · ' + Math.round(wd / 0.3048) + ' FT OF WATER · ' + Math.round(off) + ' YD OFF THE LINE' + (gap ? ' · ' + Math.round(gap) + ' YD FROM THE LAST' : '') + ' · ' + SMINE.left + ' LEFT');
}
/* the distance of a point from the field's planned line */
function smineOff(x, z) {
  const [a, b] = SMINE.line,
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
}
/* the minelaying mission */
SUB_MIS.push(['mines', 'Minelaying off Port Ugaki', 'Night. Twelve Mk 12 mines in place of the after torpedoes. Lay a field across the approach to Port Ugaki along the line in the operation order, in 100 to 150 feet of water, at irregular intervals, slow and submerged: the after torpedo room (station 7, again), F lays one. Keep outside the enemy\'s own field (inside 2.5 km of the entrance) and clear of the patrol boat; then get away to seaward.', 7]);
function smineMission() {
  const U = smineUgaki();
  smineField();
  if (WX.time !== 'night') (SUBM.wx0 = WX.time), (WX.time = 'night'), WX.apply();
  /* the line: across the approach where the water is about 130 ft deep (outside the enemy's field) */
  let d = 4000,
    best = 1e9;
  for (let k = 2800; k < 12000; k += 100) {
    const e = Math.abs(OCEAN.depthAt(...U.w(0, k)) - 39.6) /* 130 ft */;
    if (e < best - 0.5) (best = e), (d = k);
  }
  SMINE.line = [U.w(-1400, d), U.w(1400, d)];
  SMINE.left = 12;
  SMINE.on = true;
  const [x, z] = U.w(300, d + 5500);
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = -Math.atan2(-U.S.x, U.S.z) /* her bow toward the harbour */;
  q.setFromAxisAngle(SUB.YAX, SUB.hdg);
  Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 3, u: 3 * SUBP.KN, crs: subHdgDeg(), trim: 0 });
  smPatrol(d - 600);
  const [a, b] = SMINE.line,
    ent = U.w(0, 0),
    rb = (p) => pad3(brgOf(p[0] - ent[0], p[1] - ent[1])),
    ry = (p) => Math.round(Math.hypot(p[0] - ent[0], p[1] - ent[1]) / 0.9144 / 100) * 100;
  const oo = 'OPERATION ORDER: LAY TWELVE MK 12 MINES ON THE LINE FROM ' + ry(a) + ' YD BEARING ' + rb(a) + ' TO ' + ry(b) + ' YD BEARING ' + rb(b) + ' FROM THE ENTRANCE OF PORT UGAKI, IN 100 TO 150 FT OF WATER, AT IRREGULAR INTERVALS. AN ENEMY FIELD LIES INSIDE 2,500 YD OF THE ENTRANCE. A PATROL BOAT WORKS THE APPROACH.';
  subRadio(oo);
  subSay(oo, 'CAPTAIN');
}
/* a patrol boat off Port Ugaki: back and forth across the approach, d out from the entrance; it hunts as the escorts do (an escort
   with no convoy keeps its beat) */
function smPatrol(d) {
  const U = smineUgaki(),
    [px, pz] = U.w(-800, d),
    pb = SHIPPING.make('jp-ukuru', { x: px, z: pz, yw: Math.atan2(-U.A.z, U.A.x), v: 7 * SUBP.KN, kind: 'escort', name: 'PATROL BOAT' });
  pb.patrol = { u0: -2500, u1: 2500, d };
  pb.esc = { mode: 'screen', off: [0, 0], datum: null, pingT: 4, lost: 0, runs: 0, gunT: 0, conv: null };
  return pb;
}
/* each step: the patrol boats turn at the ends of their beat */
function smPatrolStep() {
  for (const s of SHIPPING.L)
    if (s.patrol && s.t && !s.t.dead) {
      const U = smineUgaki(),
        [u] = U.uv(s.m.position.x, s.m.position.z);
      const along = Math.cos(s.c0) * U.A.x - Math.sin(s.c0) * U.A.z;
      if ((u > s.patrol.u1 && along > 0) || (u < s.patrol.u0 && along < 0)) s.c0 += Math.PI;
    }
}
function smineTick() {
  if (SUBM.id !== 'mines' || SUBM.done) return;
  smPatrolStep();
  const U = smineUgaki(),
    away = Math.hypot(pos.x - U.O.x, pos.z - U.O.z);
  if (SMINE.left === 0 && away > 15000) {
    SUBM.done = true;
    const L = SMINE.L,
      q1 = (m) => (m.ft >= 100 && m.ft <= 150 ? 1 : m.ft >= 80 && m.ft <= 180 ? 0.5 : 0) * (m.off < 300 ? 1 : m.off < 600 ? 0.5 : 0.1) * (m.kn <= 4.2 ? 1 : 0.6) * (m.sub ? 1 : 0.7),
      gaps = L.filter((m) => m.gap !== null).map((m) => m.gap),
      good = gaps.filter((g) => g >= 150 && g <= 450).length / Math.max(1, gaps.length),
      sd = gaps.length ? Math.sqrt(gaps.reduce((a, g) => a + (g - gaps.reduce((x, y) => x + y, 0) / gaps.length) ** 2, 0) / gaps.length) : 0,
      score = Math.round((L.reduce((a, m) => a + q1(m), 0) / L.length) * 75 + good * 15 + (sd > 40 ? 10 : 0)),
      credit = Math.max(0, Math.round(score / 30 + Math.random() - 0.5));
    subDebrief('The minefield off Port Ugaki', score, [
      L.filter((m) => m.ft >= 100 && m.ft <= 150).length + ' of 12 in 100-150 ft of water; ' + L.filter((m) => m.off < 300).length + ' on the line',
      Math.round(good * 100) + '% of the intervals 150-450 yd' + (sd > 40 ? ', irregular' : ', too regular (a sweeper finds them)'),
      SMINE.booms ? SMINE.booms + ' ship(s) blown up on it while she was there' : 'Nothing passed over it while she was there',
      'The field is credited with ' + credit + ' ship' + (credit === 1 ? '' : 's') + ' sunk in the months after',
    ]);
    subLog('Minefield laid off Port Ugaki: ' + score + '.');
  }
}
/* the mine plan at the after room */
function sminePanel(g) {
  g.textAlign = 'left';
  g.font = '14px sans-serif';
  g.fillStyle = '#d8d4c4';
  const off = SMINE.line ? smineOff(pos.x, pos.z) : 0,
    [a, b] = SMINE.line,
    t = Math.max(0, Math.min(1, ((pos.x - a[0]) * (b[0] - a[0]) + (pos.z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))),
    nx = a[0] + (b[0] - a[0]) * t,
    nz = a[1] + (b[1] - a[1]) * t;
  const L = [
    'MINE PLAN · ' + SMINE.left + ' Mk 12 left · F lays one' + (SUBP.t - SMINE.lastT < 20 ? ' (ramming: ' + Math.ceil(20 - (SUBP.t - SMINE.lastT)) + ' s)' : ''),
    'The line: ' + Math.round(off / 0.9144) + ' yd, bearing ' + pad3(brgOf(nx - pos.x, nz - pos.z)) + ' · along it ' + Math.round(t * 100) + '%',
    'Water under her: ' + Math.round(OCEAN.depthAt(pos.x, pos.z) / 0.3048) + ' ft (lay in 100 to 150) · speed ' + (Math.abs(SUBP.u) / SUBP.KN).toFixed(1) + ' kn (4 or less)',
    SMINE.L.length ? 'Last mine ' + Math.round(Math.hypot(SMINE.L[SMINE.L.length - 1].x - pos.x, SMINE.L[SMINE.L.length - 1].z - pos.z) / 0.9144) + ' yd astern (space them 150 to 450, unevenly)' : 'No mines laid yet',
  ];
  L.forEach((l, i) => g.fillText(l, 16, 30 + i * 22));
}
