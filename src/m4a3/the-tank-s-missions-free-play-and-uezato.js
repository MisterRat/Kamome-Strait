/* THE TANK'S MISSIONS (PLAN_M4A3_Sherman_Tank 12; the shared mission menu, M): [id, title, what it is, station, the drill (optional)].
     free   Free play at Camp Buckner: the park, the range and the course, no enemy (the training drills at each station, T).
     m2     Uezato, the outpost line (mission 2, before the infantry come with T6): from Phase line Able (x 10,600) west across the
            fields into Uezato: an MG nest behind each flank, a 47 mm on the road gap, a Ha-Go dug in as a pillbox, tank-hunters in the
            cane, mines on the road, the mortars registered on the gap. Done when the 47 mm, the Ha-Go and both nests are knocked out and
            she is in the village; failed if the crew bail out. Without the infantry the tank-hunters are hers to keep off: the bow gun
            and the coax. */
/* var, not const: the game's reset runs once as the page loads, before this piece is read */
var TMIS = { on: null, t: 0, chk: 0, done: false };
function tmisClear() {
  if (TMIS) Object.assign(TMIS, { on: null, t: 0, done: false, goals: null });
}
const TMIS_LIST = [
  ['free', 'Free Play: Camp Buckner', 'The park, Buckner Range and Buckner Course; no enemy. The training drills at every station (T).', 4],
  ['m2', 'Mission 2: Uezato (no infantry yet)', 'From Phase line Able across the walled fields into Uezato: MG nests, a 47 mm on the road gap, a dug-in Ha-Go, tank-hunters in the cane, mines on the road. Knock them out and take the village.', 1],
];
/* the places, in the world (PLAN 4.1: Uezato x 9,000-10,000; Phase line Able x 10,500) */
const UEZ = {
  start: [10600, 26600, Math.PI / 2] /* facing west */,
  village: [9500, 26500],
  at47: [9800, 26350],
  hago: [9650, 26750],
  nests: [
    [9900, 26720],
    [9700, 26260],
  ],
  men: [
    [10100, 26560],
    [10050, 26440],
    [9850, 26610],
    [9760, 26500],
  ],
  mines: [
    [9990, 26405],
    [9975, 26420],
    [9960, 26392],
    [9945, 26410],
    [9930, 26398],
    [9915, 26415],
  ],
  reg: [
    [10000, 26500],
    [9800, 26400],
  ],
};
const facing = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
function tmisSetup(id) {
  TMIS.on = id;
  TMIS.t = 0;
  TMIS.done = false;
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
  iphSay('BAKER SIX', 'SIX-FOUR, MOVE OUT ON UEZATO. MG NESTS ON BOTH FLANKS, AN ANTI-TANK GUN ON THE ROAD GAP. NO INFANTRY WITH YOU YET - WATCH THE CANE. OUT', true);
}
/* each second: the mission's goals */
function tmisStep(dt) {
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
      ['In Uezato', inV],
    ];
  TMIS.goals = G;
  if (TDMG.out) return tmisEnd(false, G);
  if (G.every((g) => g[1])) tmisEnd(true, G);
}
function tmisEnd(won, G) {
  TMIS.done = true;
  const s = won ? Math.round(drillMark(TMIS.t, 300, 1200, 40) + drillMark(TDMG.hits, 2, 15, 30) + (TDMG.pens ? 0 : 30)) : 0;
  iphSay('BAKER SIX', won ? 'SIX-FOUR, WELL DONE. HOLD IN UEZATO. OUT' : 'SIX-FOUR IS OUT OF ACTION', true);
  drillReport('Uezato', s, [...G.map((g) => (g[1] ? 'Done: ' : 'Not done: ') + g[0]), 'Time ' + Math.round(TMIS.t / 60) + ' min', 'Hits taken ' + TDMG.hits + ', through ' + TDMG.pens], false, STATION.stn, won ? ' TAKEN. ' : ' FAILED. ');
}
/* the goals in the commander's orders box */
DRILLP.push({
  stn: 1,
  show: () => TMIS.on === 'm2' && !TMIS.done && !CMD.menu && STATION.stn === 1,
  html: () => '<b style="color:#9fc3d6">UEZATO</b>' + (TMIS.goals || []).map((g) => '<br>' + (g[1] ? '&#10003; ' : '&middot; ') + g[0]).join('') + '<br><span style="color:#9aa">G orders</span>',
  inDrill: true,
});
SIMS.add({
  id: 'm4a3',
  missions: TMIS_LIST,
  missionPick: (it, first) => {
    reset() /* the park, every enemy cleared (the role's spawn) */;
    paused = false;
    camMode = 1;
    tmisSetup(it[0]);
    STATION.take(it[3]);
    note(it[1].toUpperCase());
  },
});
if (typeof menuBuild === 'function') menuBuild();
