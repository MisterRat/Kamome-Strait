/* THE TANK'S MISSIONS (PLAN_M4A3_Sherman_Tank 12; the shared mission menu, M): [id, title, what it is, station, the drill (optional)].
     free   Free play at Camp Buckner: the park, the range and the course, no enemy (the training drills: the Missions menu).
     m2     Uezato, the outpost line (mission 2): with two squads of the infantry company, from the start line west across
            the fields into Uezato: an MG nest behind each flank, a 47 mm on the road gap, a Ha-Go dug in as a pillbox, tank-hunters in
            the cane, mines on the road, the mortars registered on the gap. The squads lead; pinned, they phone her. Done when the 47 mm,
            the Ha-Go and both nests are knocked out and the squads are in the village; failed if the crew bail out or both squads are
            lost.
     m3     Tabaru and the cane (mission 3): from Uezato south down the lane into Tabaru, an MG nest on each side of the lane, a 47 mm in
            the lane's mouth, tank-hunters in the cane; once the squads are in Tabaru a Japanese platoon counterattacks from the west.
            Done when the nests and the gun are out, the squads hold Tabaru and the counterattack is beaten off. */
/* var, not const: the game's reset runs once as the page loads, before this piece is read */
var TMIS = { on: null, t: 0, chk: 0, done: false };
function tmisClear() {
  if (!TMIS) return;
  Object.assign(TMIS, { on: null, t: 0, done: false, goals: null });
  /* a mission at its own hour (TSPEC hour: mission 7 at dusk) gives the player's time of day back when it is left */
  if (TMIS.wx0 != null && typeof WX !== 'undefined') (WX.hour = TMIS.wx0), (TMIS.wx0 = null), WX.apply();
}
/* the mission's hour: the shared time of day (WX) set for it, not saved to the settings; the player's own comes back on leaving it */
function tmisHour(h) {
  if (TMIS.wx0 == null) TMIS.wx0 = WX.hour;
  WX.hour = h;
  WX.apply();
}
const TMIS_LIST = [
  ['free', 'Free Play: Camp Buckner', 'The park, Buckner Range and Buckner Course; no enemy. The training drills: the Training tab.', 4],
  ['m2', 'Mission 2: Uezato', 'With two infantry squads from Phase line Able across the walled fields into Uezato: MG nests, a 47 mm on the road gap, a dug-in Ha-Go, tank-hunters in the cane, mines on the road. The squads lead and phone you their targets.', 1],
  ['m3', 'Mission 3: Tabaru and the cane', 'From Uezato down the lane into Tabaru with the squads: MG nests either side, a 47 mm in the lane, tank-hunters in the cane; then hold Tabaru against a counterattack from the west.', 1],
];
/* the places, in the world (the sea is at SEA.Y, -7.97 m: the low ground below 0 m round the marsh pond is land): the start line is
   Phase Line Able (the army's site, x 11,150); Uezato 1.5 km west of it, beyond the marsh pond; Tabaru 850 m south of Uezato, at the
   foot of Kagi Ridge */
const UEZ = {
  start: [11100, 26800, Math.PI / 2] /* facing west */,
  village: [9650, 26650],
  at47: [9900, 26870],
  hago: [9750, 26950],
  nests: [
    [10000, 27000],
    [9800, 26450],
  ],
  men: [
    [10600, 26900],
    [10500, 27000],
    [10300, 26950],
    [10150, 26900],
  ],
  mines: [
    [10710, 26790],
    [10705, 26805],
    [10700, 26820],
    [10695, 26835],
    [10690, 26850],
    [10685, 26865],
  ],
  reg: [
    [10300, 26900],
    [9900, 26870],
  ],
  squads: [
    [11120, 26720],
    [11120, 26880],
  ],
};
/* Tabaru, south of Uezato down the lane, the cane between */
const TAB = {
  start: [9650, 26700, Math.PI] /* in Uezato, facing south */,
  village: [9700, 27500],
  at47: [9750, 27250],
  nests: [
    [9550, 27150],
    [9900, 27300],
  ],
  men: [
    [9600, 26950],
    [9750, 27000],
    [9580, 27400],
    [9780, 27420],
  ],
  squads: [
    [9600, 26720],
    [9720, 26720],
  ],
  counter: [9000, 27550],
};
const facing = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
function tmisSetup(id) {
  /* a new mission: what she ran over in the last stands again (until then it stays run over: the user's, 2026-12-12) */
  if (typeof TFELL !== 'undefined') TFELL.clear();
  if (typeof crushRestore === 'function') crushRestore();
  TMIS.on = id;
  TMIS.t = 0;
  TMIS.done = false;
  islBuild() /* the villages, the tombs, the ditch, the bridge (once) */;
  if (TSPEC[id]) return tspecSet(id) /* missions 1 and 4 to 10 (the island's missions piece) */;
  if (id === 'm3') return tmisTabaru();
  if (id !== 'm2') return;
  const [sx, sz, sh] = UEZ.start;
  pos.set(sx, 0, sz);
  TANK.hdg = sh;
  dtReset();
  BA.update(pos, true);
  tankSettle();
  TMIS.e47 = eatAdd(UEZ.at47[0], UEZ.at47[1], facing(UEZ.at47[0], UEZ.at47[1], sx, sz));
  TMIS.hago = etkAdd('hago', UEZ.hago[0], UEZ.hago[1], facing(UEZ.hago[0], UEZ.hago[1], sx, sz), true);
  TMIS.nests = UEZ.nests.map(([x, z]) => en5Cave(x, z, facing(x, z, sx, sz)));
  UEZ.men.forEach(([x, z]) => en5Man(x, z));
  UEZ.mines.forEach(([x, z]) => en5Mine(x, z));
  UEZ.reg.forEach(([x, z]) => en5Reg(x, z));
  TMIS.sq = UEZ.squads.map(([x, z]) => infSquad('us', x, z, [[UEZ.village[0] + 20, UEZ.village[1] + (z > 26600 ? 40 : -40)]], 12, sh));
  iphSay('BAKER SIX', 'SIX-FOUR, MOVE OUT ON UEZATO WITH FIRST AND SECOND SQUADS. MG NESTS ON BOTH FLANKS, AN ANTI-TANK GUN ON THE ROAD GAP. STAY WITH THE INFANTRY. OUT', true);
}
function tmisTabaru() {
  const [sx, sz, sh] = TAB.start;
  pos.set(sx, 0, sz);
  TANK.hdg = sh;
  dtReset();
  BA.update(pos, true);
  tankSettle();
  TMIS.e47 = eatAdd(TAB.at47[0], TAB.at47[1], facing(TAB.at47[0], TAB.at47[1], sx, sz));
  TMIS.nests = TAB.nests.map(([x, z]) => en5Cave(x, z, facing(x, z, sx, sz)));
  TAB.men.forEach(([x, z]) => en5Man(x, z));
  TMIS.sq = TAB.squads.map(([x, z], k) => infSquad('us', x, z, [[TAB.village[0] + (k ? 30 : -30), TAB.village[1]]], 12, sh));
  TMIS.ca = null;
  iphSay('BAKER SIX', 'SIX-FOUR, TAKE TABARU WITH THE SQUADS, DOWN THE LANE. EXPECT A COUNTERATTACK ONCE YOU ARE IN. OUT', true);
}
/* the platoon with her in a mission, unless it says not (TSPEC plt: false: the landing, the stalled tank); none in free play */
function pltWith(id) {
  if (id === 'free' || (TSPEC[id] && TSPEC[id].plt === false)) return pltClear();
  pltSpawn();
}
/* each second: the mission's goals */
function tmisStep(dt) {
  if (TSPEC[TMIS.on] && !TMIS.done) return tspecStep(dt);
  if (TMIS.on === 'm3' && !TMIS.done) return tmisStep3(dt);
  if (TMIS.on !== 'm2' || TMIS.done) return;
  TMIS.t += dt;
  if ((TMIS.chk += dt) < 1) return;
  TMIS.chk = 0;
  const inV = Math.hypot(pos.x - UEZ.village[0], pos.z - UEZ.village[1]) < 70,
    G = [
      ['The 47 mm on the road gap', TMIS.e47.t.dead],
      ['The Ha-Go dug in', TMIS.hago.t.dead],
      ['The MG nest, north', TMIS.nests[0].t.dead],
      ['The MG nest, south', TMIS.nests[1].t.dead],
      ['The squads in Uezato', TMIS.sq.every((s) => !infAlive(s).length || Math.hypot(s.x - UEZ.village[0], s.z - UEZ.village[1]) < 90)],
    ];
  void inV;
  TMIS.goals = G;
  if (TDMG.out || TMIS.sq.every((s) => !infAlive(s).length)) return tmisEnd(false, G);
  if (G.every((g) => g[1])) tmisEnd(true, G);
}
function tmisEnd(won, G) {
  TMIS.done = true;
  campEnd(won) /* the campaign moves on (the campaign piece) */;
  let men = (TMIS.sq || []).reduce((a, s) => a + infAlive(s).length, 0),
    all = (TMIS.sq || []).length * 12 || 1,
    s = won ? Math.round(drillMark(TMIS.t, 300, 1200, 25) + drillMark(TDMG.hits, 2, 15, 20) + (TDMG.pens ? 0 : 15) + (men / all) * 30 + drillMark(INF.aloneT, 10, 120, 10)) : 0;
  /* friendlies she ran over (the collisions piece): off the score, in the debrief */
  const pen = typeof crushPen === 'function' ? crushPen(WT - TMIS.t) : [0, []];
  s = Math.max(0, s - pen[0]);
  iphSay('BAKER SIX', won ? 'SIX-FOUR, WELL DONE. HOLD IN UEZATO. OUT' : 'SIX-FOUR IS OUT OF ACTION', true);
  drillReport(TSPEC[TMIS.on] ? TSPEC[TMIS.on].title.replace(/^Mission \d+: /, '') : TMIS.on === 'm3' ? 'Tabaru' : 'Uezato', s, [...G.map((g) => (g[1] ? 'Done: ' : 'Not done: ') + g[0]), 'Time ' + Math.round(TMIS.t / 60) + ' min', 'Hits taken ' + TDMG.hits + ', through ' + TDMG.pens, 'The infantry ' + men + ' of ' + all + '; the tank alone ' + Math.round(INF.aloneT) + ' s', ...pen[1]], false, STATION.stn, won ? ' TAKEN. ' : ' FAILED. ');
}
function tmisStep3(dt) {
  TMIS.t += dt;
  if ((TMIS.chk += dt) < 1) return;
  TMIS.chk = 0;
  const inT = TMIS.sq.some((s) => infAlive(s).length && Math.hypot(s.x - TAB.village[0], s.z - TAB.village[1]) < 60);
  /* the counterattack: once the squads are in Tabaru, a platoon from the west */
  if (inT && !TMIS.ca) {
    TMIS.ca = infSquad('jp', TAB.counter[0], TAB.counter[1], [TAB.village], 16, -Math.PI / 2);
    iphSay('INFANTRY (PHONE)', 'TANK, ENEMY COMING FROM THE WEST, IN THE CANE!');
  }
  const G = [
    ['The 47 mm in the lane', TMIS.e47.t.dead],
    ['The MG nest, west of the lane', TMIS.nests[0].t.dead],
    ['The MG nest, east of the lane', TMIS.nests[1].t.dead],
    ['The squads in Tabaru', inT],
    ['The counterattack beaten off', !!TMIS.ca && !infAlive(TMIS.ca).length],
  ];
  TMIS.goals = G;
  if (TDMG.out || TMIS.sq.every((s) => !infAlive(s).length)) return tmisEnd(false, G);
  if (G.every((g) => g[1])) tmisEnd(true, G);
}
/* the goals in the commander's orders box */
DRILLP.push({
  stn: 1,
  show: () => TMIS.on && TMIS.on !== 'free' && !TMIS.done && !CMD.menu && STATION.stn === 1,
  html: () => '<b style="color:#9fc3d6">' + (TSPEC[TMIS.on] ? TSPEC[TMIS.on].title.replace(/^Mission \d+: /, '').toUpperCase() : TMIS.on === 'm3' ? 'TABARU' : 'UEZATO') + '</b>' + (TMIS.goals || []).map((g) => '<br>' + (g[1] ? '&#10003; ' : '&middot; ') + g[0]).join('') + '<br><span style="color:#9aa">G orders</span>',
  inDrill: true,
});
SIMS.add({
  id: 'm4a3',
  missions: TMIS_LIST,
  missionPick: (it, first) => {
    if (it[0].startsWith('drill:')) {
      /* a training drill (listed after the missions): free play at Camp Buckner, then the drill at its station */
      reset();
      paused = false;
      camMode = 1;
      tmisSetup('free');
      pltWith('free');
      cp.copy(TANK.toW(new THREE.Vector3(-15, 7, 0)).add(pos));
      return drillStart(it[0].slice(6));
    }
    if (it[0] === 'camp') {
      /* the campaign: its next mission (the campaign piece) */
      const id = CAMP_ORDER[Math.min(CAMP.i, CAMP_ORDER.length - 1)];
      it = TMIS_LIST.find((m) => m[0] === id) || it;
      reset();
      CAMP.on = true;
      TDMG.crew = CAMP.crew;
      paused = false;
      camMode = 1;
      tmisSetup(it[0]);
      pltWith(it[0]);
      cp.copy(TANK.toW(new THREE.Vector3(-15, 7, 0)).add(pos));
      if (STATION.stn !== it[3]) STATION.take(it[3]);
      return note('CAMPAIGN: ' + it[1].toUpperCase());
    }
    reset() /* the park, every enemy cleared (the role's spawn) */;
    paused = false;
    camMode = 1;
    tmisSetup(it[0]);
    pltWith(it[0]) /* the platoon's other four, formed up round her */;
    cp.copy(TANK.toW(new THREE.Vector3(-15, 7, 0)).add(pos)) /* the chase camera (the frame loop's cp) with her at once, not flying in from the park */;
    if (STATION.stn !== it[3]) STATION.take(it[3]) /* taking the station again would turn to its next view */;
    note(it[1].toUpperCase());
  },
});
if (typeof menuBuild === 'function') menuBuild();
