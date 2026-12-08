/* =====================================================================================================================
   HARDCORE: WALKING THE BOAT (the Hardcore option 'walk', as the PCE-842's torpedoman walks her deck; the shared WALKER). A station's
   key does not put him there: he walks, W A S D (Shift runs), the mouse turning his head, fore and aft down the passage through the
   compartments' watertight doors (stooping through them), up the ladder into the conning tower, and up through the upper hatch to
   the bridge and the guns on deck (surfaced only: the hatch is shut when she is down). He takes the station when he reaches it.
   Stations a few steps apart (the conning tower's periscope, TDC and sound; the bridge and the guns) he takes at once, as in game
   mode, and so do the drills and the missions when they start. On foot the bells' and the course's keys are his feet. The walk is
   station 0: its one view is wherever he is.
   ===================================================================================================================== */
const SWALK = { P: { x: 0, y: 0, z: 0 }, a: 0, pt: 0, bob: 0, to: null /* [station, view] he is walking to */, key: false, near: '', L: null, v: { name: 'ON FOOT', inside: true, walk: true, fov: 75, e: [0, 0, 0], yaw: 0, pitch: 0 } };
SUBIN.STN[0] = [SWALK.v];
const swalkFeet = () => camMode == 1 && STATION.stn === 0;
/* where he can walk: the passage from the after torpedo room to the forward one (round the maneuvering room's cubicle and the control
   room's periscope wells, to starboard of them), the ladder up to the conning tower, its deck to port of the periscopes, and the ladder
   up through the upper hatch */
function swalkLanes() {
  if (SWALK.L) return SWALK.L;
  const F = SUBIN.F,
    D = SUBIN.DECK,
    C = SUBIN.CTD,
    XL = SUBIN.XL,
    XB = SUBIN.XB,
    run = (y, p) => p.slice(1).map((q, i) => [[p[i][0], y, p[i][1]], [q[0], y, q[1]]]),
    H = [[XB - 0.45, C, 0], [XB - 0.12, C + 2.3, 0]];
  H.hatch = true;
  return (SWALK.L = [
    ...run(D, [[F(17.5), 0], [F(41), 0], [F(42.5), 0.6], [F(55.5), 0.6], [F(57), 0], [F(170), 0], [F(180), 0.55], [F(195.5), 0.55], [F(198), 0], [F(281), 0]]),
    [[F(180), D, 0.55], [XL - 0.45, D, 0]],
    [[XL - 0.45, D, 0], [XL - 0.12, C, 0]] /* the ladder to the conning tower */,
    ...run(C, [[XL - 0.12, 0], [XL + 0.7, -0.28], [XB - 0.8, -0.28], [XB - 0.45, 0]]),
    H /* the ladder through the upper hatch: its top is the bridge */,
  ]);
}
const swalkTop = () => swalkLanes().at(-1)[1];
/* the hatch is shut while she is down: he may come down it, not go up */
const swalkOk = (lane, yl, y) => !(lane.hatch && yl > y && yl > SUBIN.CTD + 0.3 && subUnder());
/* where a station's view is taken: inside, the passage beside its eye; on deck (the bridge, the guns), the top of the hatch; the
   periscope, from the conning tower */
function swalkSpot(n, j) {
  const v = n === 2 ? SUBIN.STN[2][1] : SUBIN.STN[n] && SUBIN.STN[n][j];
  if (!v) return null;
  if (!v.inside) return swalkTop();
  return WALKER.snap(swalkLanes(), v.e[0], v.e[1] - 1.62, v.e[2]);
}
const swalkHere = () => (STATION.stn === 0 ? [SWALK.P.x, SWALK.P.y, SWALK.P.z] : swalkSpot(STATION.stn, STATION.sub));
const swalkD = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const swalkName = (n, j) => SUBIN.STN[n][j].name.replace(/^THE /, '');
/* a station's key, Hardcore: a walk (the message), or null (take it at once) */
function swalkBlock(n) {
  if (!SWALK.key || !FM.use('walk') || !started) return null;
  const list = SUBIN.STN[n],
    j = STATION.stn === 0 && SWALK.to && SWALK.to[0] === n ? (SWALK.to[1] + 1) % list.length : camMode == 1 && STATION.stn === n ? (STATION.sub + 1) % list.length : 0,
    here = swalkHere(),
    to = swalkSpot(n, j);
  if (!here || !to || swalkD(here, to) < 2.5) return null;
  if (STATION.stn !== 0) {
    const v = STATION.view(),
      top = !v.inside && !v.scope;
    Object.assign(SWALK.P, { x: here[0], y: here[1], z: here[2] });
    SWALK.a = top ? Math.PI : to[0] > here[0] ? 0 : Math.PI;
    SWALK.pt = top ? -0.7 : -0.05 /* from the bridge: down the hatch, facing aft */;
    SWALK.near = '';
  }
  SWALK.to = [n, j];
  SWALK.v.name = 'ON FOOT - TO THE ' + swalkName(n, j);
  STATION.stn = STATION.sub = 0;
  camMode = 1;
  viewYaw = viewPitch = 0;
  orbReset();
  swalkStep(0);
  return 'HARDCORE: WALK TO THE ' + swalkName(n, j) + ' - W A S D, SHIFT RUNS';
}
/* each frame on foot: his head, his feet, stooping through a door, the station he reaches */
function swalkStep(dt) {
  if (STATION.stn !== 0) return;
  const L = swalkLanes(),
    P = SWALK.P;
  if (camMode == 1) {
    SWALK.a -= viewYaw;
    SWALK.pt = Math.max(-1.2, Math.min(1.0, SWALK.pt + viewPitch));
    viewYaw = viewPitch = 0;
    const { fw, sd, run } = WALKER.input();
    if (dt && (fw || sd)) SWALK.bob += WALKER.step(L, P, Math.cos(SWALK.a), -Math.sin(SWALK.a), fw, sd, run ? 3.6 : 1.5, dt, 0.22, swalkOk) * 2.2;
  }
  let duck = 0;
  if (P.y < SUBIN.DECK + 0.5) for (const xb of SUBIN.BULK) duck = Math.max(duck, 0.17 * (1 - Math.min(1, Math.abs(P.x - xb) / 0.45)));
  const v = SWALK.v;
  v.e[0] = P.x;
  v.e[1] = P.y + 1.62 - duck + Math.sin(SWALK.bob * 2) * 0.025;
  v.e[2] = P.z;
  v.yaw = SWALK.a;
  v.pitch = SWALK.pt;
  if (!dt) return;
  const here = [P.x, P.y, P.z];
  /* there: he takes it */
  if (SWALK.to) {
    const [n, j] = SWALK.to,
      sp = swalkSpot(n, j);
    if (sp && swalkD(here, sp) < 0.5) return (SWALK.to = null), STATION.put(n, j);
  }
  /* passing another station: its name, and its key */
  let nr = '';
  for (const n of [2, 3, 4, 5, 6, 7, 9])
    for (let j = 0; j < (n === 7 ? 2 : 1); j++) {
      const sp = swalkSpot(n, j);
      if (sp && swalkD(here, sp) < 1.0) nr = n + '.' + j;
    }
  if (nr && nr !== SWALK.near) {
    const [n, j] = nr.split('.').map(Number);
    note(swalkName(n, j) + ' - ' + n + ' TAKES IT');
  }
  SWALK.near = nr;
}
/* back aboard at the start (a restart): at the bridge, not on foot */
function swalkReset() {
  SWALK.to = null;
  if (STATION.stn === 0) (STATION.stn = 1), (STATION.sub = 0);
}
