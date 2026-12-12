/* THE TANK'S MISSIONS ON THE ISLAND (PLAN_M4A3_Sherman_Tank 12; T7): missions 1 and 4 to 10, each a setup and its goals (TSPEC), run by
   the mission piece's TMIS (the goals in the commander's box, the debrief at the end; failed if the crew bail out). The places are LAND.P.
     1  The landing         off the LCM on Beach Orange, up the beach exit through the mines (a lane taped by the engineers) to Camp
                            Buckner
     4  The tombs           the tombs on Kagi Ridge's east slope, their doors fire ports: HE through each; two squads
     5  The ditch           escort the engineers to the tank ditch under the ridge's MG nests and the mortars; they bridge it in a
                            minute's work at its edge; then she crosses
     6  Kagi Ridge          Blowtorch and Corkscrew on the ridge's three caves: hold each port while a squad works onto the bank above it
     7  Counterattack       on the ridge's crest: Chi-Ha and Ha-Go tanks with a platoon come up from Tomari grove; hold
     8  The stalled tank    a Sherman stopped by a mine in front of the line: hold it for five minutes until the M32 comes, against the
                            engineers sent to blow it; the tow route mined
     9  Hill 56             caves on three sides of the hill, mines in the gaps between; two squads onto the top
     10 The bridge          the coral road's longest causeway bridge on the neck to Port Ugaki: a 47 mm covers it from the far end,
                            a demolition party is setting its charges: kill them before the charges are set (a minute's work at its middle) */
const TSPEC = {};
/* her start: on firm ground. A paddy holds her to a crawl in 1st (BA.K.paddy), so a start that falls in one moves to the nearest
   firm spot within 250 m (the plots there are big: mission 8's field is 400 m of paddy, its road 140 m north), the tank's length clear of the paddy and above the sea (the playthroughs found missions 7, 8 and 9 starting in
   paddies on the ridge and the hill) */
const tFirm = (x, z) => [[0, 0], [4, 0], [-4, 0], [0, 3], [0, -3]].every(([a, b]) => BA.kind(x + a, z + b) !== BA.K.paddy) && WORLD.hm(x, z) > SEA.Y + 1;
const tPlace = (x, z, h) => {
  pos.set(x, 0, z);
  BA.update(pos, true);
  if (!tFirm(x, z))
    find: for (let r = 8; r <= 250; r += 8)
      for (let a = 0; a < 6.283; a += 5 / r)
        if (tFirm(x + Math.cos(a) * r, z + Math.sin(a) * r)) {
          pos.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r);
          break find;
        }
  TANK.hdg = h;
  dtReset();
  BA.update(pos, true);
  tankSettle();
};
/* headings (0 north, + turning left) */
const hWest = Math.PI / 2,
  hEast = -Math.PI / 2,
  hSouth = Math.PI;
const near2 = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
const sqAt = (s, p, r) => infAlive(s).length && near2([s.x, s.z], p, r);
TSPEC.m1 = {
  title: 'Mission 1: The landing',
  plt: false /* her LCM lands her alone */,
  what: 'Off the LCM on Beach Orange and up the beach exit to Camp Buckner: the exit is mined, the engineers have taped a lane through.',
  set(M) {
    const F = FS.army.find((a) => a.id === 'beach'),
      [bx, bz] = F ? [F.O.x, F.O.z] : LAND.P.beach,
      inl = (d) => (F ? F.w(0, -d) : [bx, bz + d]) /* inland from the water's edge (the site's frame: d < 0 inland) */;
    const [tx, tz] = inl(45),
      [cx, cz] = LAND.P.camp;
    tPlace(tx, tz, facing(tx, tz, cx, cz));
    const [lx, lz] = inl(-12);
    M.lcm = en5Mesh(MODELS.get('us-lcm3'), lx, SEA.Y, lz, TANK.hdg) /* the LCM at the water's edge, her ramp down */;
    /* the mines across the exit, a lane through them, its tapes */
    const [ex, ez] = inl(190);
    M.gap = [ex, ez] /* the lane's gap (the objective marker) */;
    for (let u = -100; u <= 100; u += 7) if (Math.abs(u) > 6) {
      const [x, z] = F ? F.w(u, -190 + ((u * 7) % 9) - 4) : [ex + u, ez];
      en5Mine(x, z);
    }
    const { part, bx: B } = GX;
    en5Mesh([-1, 1].map((s) => part(B(40, 0.05, 0.08), 0xf2f2ea, 0, 0.35, s * 5)), ex, WORLD.hm(ex, ez), ez, TANK.hdg);
    iphSay('BEACHMASTER', 'SIX-FOUR, THE EXIT IS MINED - KEEP BETWEEN THE TAPES. OUT', true);
  },
  goals: () => [['Through the mines with both tracks', !TDMG.track], ['At Camp Buckner', near2([pos.x, pos.z], LAND.P.camp, 60)]],
  win: (G) => G[1][1],
  fail: () => TDMG.track,
};
TSPEC.m4 = {
  title: 'Mission 4: The tombs',
  what: 'The turtle-back tombs on Kagi Ridge\'s east slope are pillboxes, their doors fire ports. With two squads: HE through each door.',
  set(M) {
    tPlace(10000, 27350, hWest);
    M.posts = [
      [8780, 27240],
      [8820, 27310],
      [8800, 27390],
      [8840, 27460],
    ].map(([x, z]) => islTombPost(x, z, hEast));
    M.sq = [
      [10020, 27290],
      [10020, 27420],
    ].map(([x, z]) => infSquad('us', x, z, [[8900, z]], 12, hWest));
    iphSay('BAKER SIX', 'SIX-FOUR, THE TOMBS ON THE SLOPE AHEAD ARE PILLBOXES. PUT HE THROUGH THE DOORS. OUT', true);
  },
  goals: (M) => [...M.posts.map((c, i) => ['Tomb ' + (i + 1), c.t.dead]), ['The squads on the slope', M.sq.every((s) => !infAlive(s).length || s.x < 9000)]],
};
TSPEC.m5 = {
  title: 'Mission 5: The ditch',
  what: 'Escort the engineers to the tank ditch under Kagi Ridge: keep the ridge\'s MG nests quiet while they bridge it (a minute at its edge), then cross.',
  set(M) {
    islDitch(true);
    tPlace(10250, 27250, hWest);
    M.nests = [
      [8950, 27100],
      [8900, 27450],
    ].map(([x, z]) => en5Cave(x, z, hEast));
    const [dx, dz] = LAND.P.ditch;
    M.edge = [dx + 22, dz];
    en5Reg(dx + 20, dz);
    M.eng = infSquad('us', 10200, 27250, [M.edge], 6, hWest);
    M.eng.name = 'ENGINEERS';
    M.work = 0;
    iphSay('BAKER SIX', 'SIX-FOUR, TAKE THE ENGINEERS UP TO THE DITCH AND COVER THEM WHILE THEY BRIDGE IT. OUT', true);
  },
  tick(M, dt) {
    if (!LAND.bridged && sqAt(M.eng, M.edge, 12) && !M.eng.pin) M.work += dt;
    if (!LAND.bridged && M.work > 60) islDitch(false), iphSay('ENGINEERS (PHONE)', 'TANK, THE DITCH IS BRIDGED - COME ON OVER');
  },
  goals: (M) => [['The ditch bridged', LAND.bridged], ['Across the ditch', pos.x < LAND.P.ditch[0] - 40]],
  fail: (M) => !infAlive(M.eng).length && !LAND.bridged,
};
TSPEC.m6 = {
  title: 'Mission 6: Kagi Ridge',
  what: 'Blowtorch and Corkscrew on the ridge\'s three caves: hold each fire port quiet while a squad works round onto the bank above it.',
  set(M) {
    islDitch(false);
    tPlace(9700, 27250, hWest);
    M.caves = [
      [8950, 27000],
      [8980, 27250],
      [8950, 27500],
    ].map(([x, z]) => en5Cave(x, z, hEast));
    M.caves.forEach((c) => (c.t.hp = c.t.hp0 = 1e9)) /* sealed from above, not shot out */;
    M.sq = M.caves.map((c, i) => infSquad('us', 9650, 26950 + i * 300, [[LAND.P.ditch[0] - 30, c.port.z + (i - 1) * 120], [c.port.x - 25, c.port.z]], 10, hWest));
    M.held = [0, 0, 0];
    iphSay('BAKER SIX', 'SIX-FOUR, BLOWTORCH AND CORKSCREW ON THE THREE CAVES. HOLD THE PORTS. OUT', true);
  },
  tick(M, dt) {
    M.caves.forEach((c, i) => {
      if (c.t.dead) return;
      if (sqAt(M.sq[i], [c.port.x - 25, c.port.z], 10)) M.held[i] += dt;
      if (M.held[i] > 20) (c.t.dead = true), fxAdd(c.port.clone(), 0x4a4038, 4, 14, 6, 1.5, false), iphSay('INFANTRY (PHONE)', 'TANK, CAVE ' + (i + 1) + ' IS SEALED');
    });
  },
  goals: (M) => M.caves.map((c, i) => ['Cave ' + (i + 1) + ' sealed', c.t.dead]),
  fail: (M) => M.sq.every((s) => !infAlive(s).length),
};
TSPEC.m7 = {
  title: 'Mission 7: Counterattack at dusk',
  hour: 17.95 /* dusk: the sun on the horizon behind them, the light going (the shared time of day) */,
  what: 'On Kagi Ridge\'s crest: Chi-Ha and Ha-Go tanks and a platoon come up from Tomari grove. Hold the ridge.',
  set(M) {
    islDitch(false);
    const [kx, kz] = LAND.P.kagi;
    tPlace(kx, kz, hWest);
    /* they come out of Tomari grove toward the ridge: met 1,200 m out (from the grove itself, 2.4 km, the playthrough had them nine
       minutes on the way) */
    const [gx, gz] = LAND.P.tomari,
      gd = Math.hypot(gx - kx, gz - kz),
      tx = kx + ((gx - kx) * 1200) / gd,
      tz = kz + ((gz - kz) * 1200) / gd;
    M.tanks = [
      ['chiha', tx + 200, tz - 300],
      ['chiha', tx + 260, tz - 150],
      ['chiha', tx + 200, tz + 50],
      ['hago', tx + 120, tz - 220],
      ['hago', tx + 140, tz - 60],
    ].map(([k, x, z]) => etkAdd(k, x, z, facing(x, z, kx, kz), false));
    M.jp = infSquad('jp', tx + 80, tz - 150, [[kx - 40, kz]], 16, facing(tx, tz, kx, kz));
    M.sq = [infSquad('us', kx + 30, kz - 60, [], 12, hWest)];
    iphSay('BAKER SIX', 'SIX-FOUR, ENEMY ARMOR AND INFANTRY COMING UP FROM TOMARI GROVE. HOLD THE RIDGE. OUT', true);
  },
  goals: (M) => [['Their tanks', M.tanks.every((e) => e.t.dead)], ['Their platoon', !infAlive(M.jp).length]],
  fail: (M) => infAlive(M.jp).some((m) => Math.hypot(m.m.position.x - LAND.P.kagi[0], m.m.position.z - LAND.P.kagi[1]) < 20) && !infAlive(M.sq[0]).length,
};
TSPEC.m8 = {
  title: 'Mission 8: The stalled tank',
  plt: false /* the platoon's other tanks are the line she holds in front of */,
  what: 'A Sherman stopped by a mine in front of the line: hold it for five minutes until the M32 comes to tow it, against the engineers sent to blow it. The tow route is mined.',
  set(M) {
    islDitch(false);
    tPlace(9800, 27650, hWest);
    M.st = [9350, 27620];
    M.wreck = en5Mesh(MODELS.get('us-m4a3'), M.st[0], WORLD.hm(M.st[0], M.st[1]), M.st[1], hWest + 0.3);
    for (let i = 0; i < 5; i++) en5Mine(9420 + i * 70, 27630 + ((i * 13) % 20) - 10);
    M.jp = [infSquad('jp', 8900, 27450, [M.st], 6, hEast), infSquad('jp', 8850, 27800, [M.st], 6, hEast)];
    M.sq = [infSquad('us', 9780, 27590, [], 12, hWest)];
    M.blown = false;
    /* the M32B3 (the M32 piece): from the east along the road that runs north of the paddies (z = 27,500 + (x - 9,300) / 20), then
       south off it across the fallow plot to her, clear of the mines east of her: about four minutes to her, half a minute hooking up,
       then it tows her back up to the road at a walk */
    const rz = (x) => 27500 + (x - 9300) / 20;
    recSpawn([[11000, rz(11000)], [10200, rz(10200)], [M.st[0], rz(M.st[0])], [M.st[0], M.st[1] - 14]], M.wreck);
    iphSay('BAKER SIX', 'SIX-FOUR, HOLD THAT STALLED TANK. THE M32 IS FIVE MINUTES OUT. THE ROUTE TO IT IS MINED. OUT', true);
  },
  tick(M, dt) {
    recStep(dt);
    /* the engineers go for her where she is, towed or not */
    M.st[0] = M.wreck.position.x;
    M.st[1] = M.wreck.position.z;
    if (!M.blown && M.jp.some((s) => sqAt(s, M.st, 6))) (M.blown = true), explode(new THREE.Vector3(M.st[0], WORLD.hm(M.st[0], M.st[1]) + 1.5, M.st[1]), 9), iphSay('INFANTRY (PHONE)', 'THEY BLEW HER!');
  },
  goals: (M) => [['The stalled tank held', !M.blown], ['The M32 hooked up', !!REC.e && ['tow', 'done'].includes(REC.e.st)], ['Towed 60 m clear', !!REC.e && REC.e.towed > 60 && !M.blown]],
  win: (G) => G[2][1],
  fail: (M) => M.blown || !!(REC.e && REC.e.dead) /* or the M32 knocked out */,
};
TSPEC.m9 = {
  title: 'Mission 9: Hill 56',
  what: 'The southern anchor: caves on three sides of Hill 56, mines in the gaps between. Knock out the caves; two squads onto the top.',
  set(M) {
    const [hx, hz] = LAND.P.hill56;
    tPlace(hx + 1100, hz - 100, hWest);
    M.caves = [
      [hx + 260, hz - 40, hEast],
      [hx + 30, hz - 260, 0],
      [hx + 40, hz + 250, hSouth],
    ].map(([x, z, f]) => en5Cave(x, z, f));
    for (let i = 0; i < 8; i++) en5Mine(hx + 330 + (i % 2) * 15, hz - 180 + i * 45);
    M.sq = [
      [hx + 1080, hz - 200],
      [hx + 1080, hz + 20],
    ].map(([x, z]) => infSquad('us', x, z, [[hx + 300, z < hz - 100 ? hz - 120 : hz + 60], [hx, hz]], 12, hWest));
    iphSay('BAKER SIX', 'SIX-FOUR, HILL 56. CAVES ON THREE SIDES, MINES IN THE GAPS. GET THE SQUADS ON TOP. OUT', true);
  },
  goals: (M) => [...M.caves.map((c, i) => ['Cave ' + (i + 1), c.t.dead]), ['The squads on the top', M.sq.some((s) => sqAt(s, LAND.P.hill56, 30))]],
  fail: (M) => M.sq.every((s) => !infAlive(s).length),
};
TSPEC.m10 = {
  title: 'Mission 10: The bridge',
  what: 'The coral road north up the neck to Port Ugaki crosses the water on a 540 m causeway bridge: a 47 mm covers it from the far end and a demolition party is setting its charges at the middle. Stop them before the charges are set (a minute\'s work).',
  set(M) {
    const B = LAND.bridge();
    M.B = B;
    const [sx, sz] = B ? B.at(B.ia - 40) : [2390, 23330],
      [nx, nz] = B ? B.at(B.ib + 12) : [2412, 22200],
      [mx, mz] = B ? B.mid : [2440, 22520];
    M.mid = [mx, mz];
    M.south = B ? B.at(B.ia - 4) : [2425, 22923];
    tPlace(sx, sz, facing(sx, sz, mx, mz));
    M.gun = eatAdd(nx + 30, nz, facing(nx, nz, sx, sz));
    M.party = infSquad('jp', nx, nz, [[mx, mz]], 6, facing(nx, nz, mx, mz));
    M.work = 0;
    M.blown = false;
    iphSay('BAKER SIX', 'SIX-FOUR, THEY ARE MINING THE BRIDGE ON THE NECK. GET THERE BEFORE IT GOES. OUT', true);
  },
  tick(M, dt) {
    if (!M.blown && sqAt(M.party, M.mid, 10)) M.work += dt;
    if (!M.blown && M.work > 60) (M.blown = true), explode(new THREE.Vector3(M.mid[0], 0, M.mid[1]), 20), iphSay('BAKER SIX', 'THE BRIDGE IS DOWN', true);
  },
  goals: (M) => [['The demolition party', !infAlive(M.party).length], ['The 47 mm', M.gun.t.dead], ['At the bridge', near2([pos.x, pos.z], M.south, 60)]],
  fail: (M) => M.blown,
};
/* the menu: after mission 3, in order */
TMIS_LIST.splice(1, 0, ['m1', TSPEC.m1.title, TSPEC.m1.what, 4]);
for (const id of ['m4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10']) TMIS_LIST.push([id, TSPEC[id].title, TSPEC[id].what, 1]);
/* setting up and running one (the mission piece calls these for a TSPEC mission) */
function tspecSet(id) {
  islBuild();
  const M = (TMIS.M = { id });
  if (TSPEC[id].hour != null) tmisHour(TSPEC[id].hour);
  TSPEC[id].set(M);
  TMIS.sq = M.sq || [];
}
function tspecStep(dt) {
  const S = TSPEC[TMIS.on],
    M = TMIS.M;
  TMIS.t += dt;
  if (S.tick) S.tick(M, dt);
  if ((TMIS.chk += dt) < 1) return;
  TMIS.chk = 0;
  const G = S.goals(M);
  TMIS.goals = G;
  if (TDMG.out || (S.fail && S.fail(M))) return tmisEnd(false, G);
  if (S.win ? S.win(G) : G.every((g) => g[1])) tmisEnd(true, G);
}
if (typeof menuBuild === 'function') menuBuild();
