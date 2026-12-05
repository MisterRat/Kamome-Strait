/* THE COMMANDER'S ORDERS (station 1; PLAN_M4A3_Sherman_Tank 5.1, 7.1; T4), in FM 17-67's interphone words. At the commander's station
   G opens the orders (Q / E choose, Space gives it, or click it), in the orders box on the left of the screen (the shared drill
   framework's station box: DRILLP, the split layout), the drills on the right. The AI crew carry them out at the stations the player is
   not at.
     the driver's orders  MOVE OUT, SPEED UP, SLOW DOWN, LEFT, RIGHT, STEADY, STOP, BACK UP, FOLLOW THE ROUTE: the AI driver drives her
                          through DRV.ai (the drive train's own controls, the automatic gears); LEFT and RIGHT turn her until STEADY
     the route            station 1 a third time: the map board (the shared CHART, NAVCHART), the route laid with the mouse and keys as in
                          the PCE (Enter at the map engages it); the shared waypoint navigation (NAV) gives the AI driver the point to
                          make for, and suspends the route when an enemy is in sight
   Taking the driver's station (4) yourself, or driving with W / A / S / D in the chase view, takes her from the AI driver (the route is
   kept, disengaged). */
const CMD = {
  menu: false,
  page: 0 /* 0 the driver's orders, 1 the gunner's, 2 the radio */,
  sel: 0,
  on: false /* the AI driver has orders */,
  spd: 0 /* the speed ordered, m/s (- astern) */,
  turn: 0 /* -1 left, +1 right, 0 none */,
  hold: null /* the heading to hold (STEADY) */,
  map: null /* the map board's canvas */,
  mapT: 0,
  last: '',
};
const CMD_SPD = [2.5, 5, 8, 11.5] /* the AI driver's speeds: walking pace, slow, medium, fast (m/s) */;
/* the orders: [the words on the interphone, what they do] */
const CMD_ORD = [
  ['DRIVER MOVE OUT', () => cmdGo(Math.max(CMD.spd, CMD_SPD[1]))],
  ['DRIVER SPEED UP', () => cmdGo(CMD_SPD.find((v) => v > CMD.spd + 0.1) || CMD_SPD[CMD_SPD.length - 1])],
  ['DRIVER SLOW DOWN', () => cmdGo([...CMD_SPD].reverse().find((v) => v < CMD.spd - 0.1) || CMD_SPD[0])],
  ['DRIVER LEFT', () => cmdTurn(-1)],
  ['DRIVER RIGHT', () => cmdTurn(1)],
  ['DRIVER STEADY', () => ((CMD.turn = 0), (CMD.hold = TANK.hdg))],
  ['DRIVER STOP', () => cmdStop()],
  ['DRIVER BACK UP', () => (NAV.on && NAV.off(), cmdGo(-2.5), (CMD.turn = 0), (CMD.hold = TANK.hdg))],
  ['DRIVER FOLLOW THE ROUTE', () => (NAV.pts.length ? (NAV.engage(true), cmdGo(CMD_SPD[2])) : note('NO ROUTE - LAY IT ON THE MAP BOARD (1 AGAIN)'))],
];
const cmdSay = (t) => ((CMD.last = t), iphSay('COMMANDER', t)) /* on the interphone */;
function cmdGo(v) {
  CMD.on = true;
  CMD.spd = v;
  if (CMD.hold == null && !CMD.turn) CMD.hold = TANK.hdg;
}
function cmdTurn(d) {
  iphSay('DRIVER', 'CHANGING COURSE');
  if (NAV.on) NAV.off('ROUTE DISENGAGED: THE COMMANDER HAS THE DRIVER');
  CMD.turn = d;
  CMD.hold = null;
  if (!CMD.on || CMD.spd === 0) cmdGo(CMD_SPD[0]) /* the controlled differential cannot turn her standing: she moves off to turn */;
}
function cmdStop() {
  if (NAV.on) NAV.off('ROUTE DISENGAGED: STOPPED');
  CMD.spd = 0;
  CMD.turn = 0;
  CMD.hold = null;
}
/* give an order (from the menu or a click) */
function cmdGive(i) {
  const o = CMD_ORD[i];
  if (!o) return;
  if (cmdCat(o[0]) !== 2) cmdSay(o[0]) /* the radio orders say their own words, on the net */;
  o[1]();
}
/* the orders on the page open: the driver's (G once), the gunner's (G twice), the radio (G three times); their places in CMD_ORD */
const cmdCat = (w) => (w.startsWith('DRIVER') ? 0 : w.startsWith('RADIO') ? 2 : 1);
const cmdPage = () => CMD_ORD.map((o, i) => i).filter((i) => cmdCat(CMD_ORD[i][0]) === CMD.page);
/* the commander's keys (the shared drills' station keys, before a drill's): G the driver's orders, again the gunner's, again closed;
   with them open Q / E and Space */
function cmdKey(code, rep) {
  if (STATION.stn !== 1 || camMode != 1) return false;
  if (code === 'KeyG') return rep || (CMD.menu ? (CMD.page === 2 ? (CMD.menu = false) : ((CMD.page++), (CMD.sel = 0))) : ((CMD.menu = true), (CMD.page = 0), (CMD.sel = 0)), true);
  if (!CMD.menu) return false;
  if (code === 'Backspace') return rep || ((CMD.menu = false), true) /* close the orders (the controller's D-pad left) */;
  const P = cmdPage();
  if (code === 'KeyQ' || code === 'KeyE') return rep || ((CMD.sel = (CMD.sel + (code === 'KeyE' ? 1 : -1) + P.length) % P.length), true);
  if (code === 'Space') return rep || (cmdGive(P[CMD.sel]), true);
  return false;
}
/* the orders box (a DRILLP entry: shown at station 1 with the orders open, or while the AI driver has orders) */
const cmdSpdWord = () => (CMD.spd < 0 ? 'BACKING' : CMD.spd === 0 ? 'STOPPED' : ['WALKING PACE', 'SLOW', 'MEDIUM', 'FAST'][CMD_SPD.indexOf(CMD.spd)] || 'MOVING');
function cmdHtml() {
  let h = '<b style="color:#9fc3d6">COMMANDER - ORDERS</b>';
  if (CMD.menu) {
    h += '<br><span style="color:#9aa">' + (['THE DRIVER', 'THE GUNNER (fire commands)', 'THE RADIO'][CMD.page]) + '</span>';
    cmdPage().forEach((i, k) => {
      const o = CMD_ORD[i];
      h += '<div class="dbI" data-i="' + i + '">' + (k === CMD.sel ? '<b style="color:#ffd27a">&#9656; ' + o[0] + '</b>' : '&nbsp;&nbsp;' + o[0]) + '</div>';
    });
  }
  h +=
    '<br>Driver: <b>' + (NAV.on ? (NAV.sus ? 'ROUTE SUSPENDED - ENEMY IN SIGHT' : 'ON THE ROUTE, WAYPOINT ' + (NAV.i + 1) + ' OF ' + NAV.pts.length) : CMD.on ? cmdSpdWord() + (CMD.turn ? (CMD.turn < 0 ? ', TURNING LEFT' : ', TURNING RIGHT') : '') : 'AWAITING ORDERS') + '</b>' +
    (CMD.last ? '<br><span style="color:#b8c4c8">Last: ' + CMD.last + '</span>' : '') +
    '<br><span style="color:#9aa">' + (CMD.menu ? '<b>Q / E</b> choose &middot; <b>Space</b> give it (or click) &middot; <b>G</b> ' + (['the gunner', 'the radio', 'close'][CMD.page]) + ' &middot; <b>Backspace</b> close' : '<b>G</b> orders &middot; <b>1</b> again: buttoned up, the map board') + '</span>';
  return h;
}
DRILLP.push({ stn: 1, show: () => STATION.stn === 1 && (CMD.menu || CMD.on || NAV.on), html: cmdHtml, click: (i) => ((CMD.sel = Math.max(0, cmdPage().indexOf(i))), cmdGive(i)), inDrill: true });
/* the AI driver: each step, the commander's orders (or the route) into the drive train's controls (DRV.ai) */
function cmdStep() {
  const playerDrives = camMode == 1 && STATION.stn === 4,
    hands = camMode != 1 && (kb('thrUp') || kb('thrDn') || kb('rollL') || kb('rollR') || (TPAD && (TPAD.fw || TPAD.tu)) || (TTCH && (TTCH.fw || TTCH.tu))) /* the keys, the controller's left stick, the touch lever */;
  if (playerDrives || hands) {
    if (CMD.on || NAV.on) {
      if (NAV.on) NAV.off('ROUTE DISENGAGED: YOU HAVE THE DRIVER');
      CMD.on = false;
      CMD.spd = 0;
      CMD.turn = 0;
      DRV.ai = null;
    }
    return;
  }
  if (!CMD.on && !NAV.on) return;
  const P = NAV.aim();
  let vt = CMD.spd,
    tu = 0;
  const wrap = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (P) {
    /* the route: steer for the waypoint, slower in a sharp turn */
    const err = wrap(Math.atan2(-(P.x - pos.x), -(P.z - pos.z)) - TANK.hdg);
    tu = Math.max(-1, Math.min(1, -err * 2.5));
    vt = Math.abs(err) > 0.6 ? CMD_SPD[0] : Math.max(CMD_SPD[1], CMD.spd);
  } else if (NAV.on && NAV.sus) vt = 0 /* an enemy in sight: she stops for the commander's orders */;
  else if (CMD.turn) tu = CMD.turn;
  else if (CMD.hold != null) tu = Math.max(-1, Math.min(1, -wrap(CMD.hold - TANK.hdg) * 2.5));
  /* the accelerator and the brakes for the speed ordered */
  const dv = vt - DRV.v;
  /* to stop: the brakes down to a crawl, then nothing (the automatic box takes S at a standstill as reverse; the parking brake holds her) */
  let fw = vt === 0 ? (DRV.v > 0.5 ? -1 : DRV.v < -0.5 ? 1 : 0) : Math.max(-1, Math.min(1, dv * 0.6 + (vt > 0 ? 0.2 : -0.2)));
  if (vt > 0 && DRV.v < -0.3) fw = 1;
  if (vt < 0 && DRV.v > 0.3) fw = -1;
  DRV.ai = { fw, tu };
}
/* the map board: the shared chart on a board in front of him, the mouse and the keys passed to it */
function cmdMapEl() {
  if (CMD.map) return CMD.map;
  const c = document.createElement('canvas');
  c.width = NAVCHART.W;
  c.height = NAVCHART.H;
  c.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);height:86vh;max-width:96vw;border:6px solid #5a4a30;border-radius:6px;box-shadow:0 0 0 200vmax rgba(10,8,6,.55);z-index:5;display:none;background:#cbbf9a';
  const px = (e) => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height];
  };
  const stop = (e) => (e.stopPropagation(), e.preventDefault());
  c.addEventListener('mousedown', (e) => (stop(e), NAVCHART.down(...px(e), e.button)));
  c.addEventListener('mousemove', (e) => NAVCHART.move(...px(e)));
  window.addEventListener('mouseup', (e) => c.style.display !== 'none' && NAVCHART.up(...px(e)));
  c.addEventListener('wheel', (e) => (stop(e), NAVCHART.wheel(...px(e), e.deltaY)), { passive: false });
  c.addEventListener('contextmenu', stop);
  document.body.appendChild(c);
  return (CMD.map = c);
}
const cmdMapOn = () => camMode == 1 && STATION.stn === 1 && STATION.view() && STATION.view().map && started && !paused && !PHOTO.on && !ROAM.on;
/* each frame's screen: the map board shown and drawn (ten times a second); the cupola's vision blocks */
function cmdHud(dt) {
  const on = cmdMapOn();
  if (on || CMD.map) cmdMapEl().style.display = on ? '' : 'none';
  if (on && (CMD.mapT += dt || 0.016) > 0.1) {
    CMD.mapT = 0;
    if (NAVCHART.V.x == null) NAVCHART.centre();
    NAVCHART.draw(CMD.map.getContext('2d'));
  }
}
/* the keys at the map board: the chart's (Enter engages the route, Delete, [ ], Tab, L, - =, Home) */
const cmdMapKey = (e) => (cmdMapOn() && NAVCHART.key(e.code, e.shiftKey) ? (e.preventDefault(), true) : false);
/* the tank on the shared waypoint navigation */
SIMS.add({
  id: 'm4a3',
  navAble: true,
  navSay: (t) => note('DRIVER: ' + t),
  /* a leg she can drive: not through the sea (the ground at least half a metre up all along it) */
  navLegOK: (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 40));
    for (let k = 0; k <= n; k++) if (WH(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n) < 0.5) return false;
    return true;
  },
  navGo: () => cmdGo(Math.max(CMD.spd, CMD_SPD[2])),
  navDone: () => cmdStop(),
});
if (SIMS.on('m4a3')) NAV.load();
