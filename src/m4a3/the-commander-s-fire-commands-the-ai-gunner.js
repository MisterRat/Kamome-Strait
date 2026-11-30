/* THE COMMANDER'S FIRE COMMANDS AND THE AI GUNNER (station 1; PLAN_M4A3_Sherman_Tank 5.1, 7.1; T4). The fire commands join the driver's
   orders in the commander's orders box (G; Q / E, Space), in FM 17-12's order: the alert, the ammunition, the target, the range, FIRE.
   The target is where the commander is looking (the cross in the middle of his view while the orders are open): the first board, or
   the ground, along his line of sight. The AI gunner (when the player is not at the gunner's station) answers IDENTIFIED, lays the
   in-game gun on it at the mount's rates with the range from the firing table (gunRange), waits for the loader's UP and fires: ON THE
   WAY. The commander senses the burst and corrects in mils (UP TWO, DOWN TWO, LEFT TWO, RIGHT TWO): the gunner fires again on each
   correction. FIRE AGAIN repeats; CEASE FIRE ends it. With COAX the gunner fires bursts at the target until ceased.
   The AI loader is the in-game gun's own (G75's loader): it loads the round called; a wrong round already in the in-game gun is taken
   out and put back in the ready rack. */
var GUN = {
  on: false /* the AI gunner has a fire command */,
  T: null /* the target point, in the world */,
  ammo: 'HE',
  coax: false,
  shots: 0 /* rounds to fire (one for each FIRE or correction) */,
  cx: 0 /* the corrections, mils: + right */,
  cy: 0 /* + up */,
  laid: false,
  burst: 0,
  xh: null /* the commander's cross */,
};
const MIL = 1 / 1018.6;
/* along the commander's line of sight: the first board, else the ground (to 2,500 m) */
function gunTarget() {
  const P = new THREE.Vector3(),
    D = new THREE.Vector3();
  SIMS.cur.eye(P, D);
  const a = P.clone(),
    b = new THREE.Vector3();
  for (let s = 0; s < 1250; s++) {
    b.copy(a).addScaledVector(D, 2);
    for (const B of G75.boards || []) {
      const h = g75Board(B, a, b);
      if (h) return { p: h, kind: 'TANK' };
    }
    if (b.y < BA.GH(b.x, b.z)) return { p: a.clone(), kind: 'TROOPS' };
    a.copy(b);
  }
  return null;
}
const gunYd = (m) => Math.max(100, Math.round(m / 0.9144 / 100) * 100);
/* a fire command: ammo 'AP', 'HE', 'SMK' or 'COAX' */
function gunCommand(ammo) {
  const t = gunTarget();
  if (!t) return cmdSay('NO TARGET IN SIGHT - LOOK AT IT (THE CROSS) AND GIVE THE COMMAND');
  const r = t.p.distanceTo(pos),
    yd = gunYd(r);
  Object.assign(GUN, { on: true, T: t.p, ammo: ammo === 'COAX' ? GUN.ammo : ammo, coax: ammo === 'COAX', shots: ammo === 'COAX' ? 0 : 1, cx: 0, cy: 0, laid: false, burst: 0 });
  if (!GUN.coax) G75.call = ammo;
  cmdSay('GUNNER - ' + (GUN.coax ? 'COAX' : G75.R[ammo].name === 'SMOKE' ? 'SMOKE' : ammo) + ' - ' + (GUN.coax ? 'TROOPS' : t.kind) + ' - ' + yWords(yd) + ' - FIRE');
  if (G75.loaded && G75.loaded !== G75.call && !GUN.coax) {
    G75.ready[G75.loaded]++ /* the loader takes the wrong round out, back to the ready rack */;
    G75.loaded = null;
    say75('LOADER', 'UNLOADING');
  }
  if (gunPlayer()) note('YOU ARE THE GUNNER: LAY ON IT AND FIRE');
  else say75('GUNNER', 'IDENTIFIED');
}
function gunCorrect(dx, dy, words) {
  if (!GUN.on) return cmdSay('NO FIRE COMMAND GIVEN');
  GUN.cx += dx;
  GUN.cy += dy;
  GUN.laid = false;
  if (!GUN.coax) GUN.shots = 1;
  cmdSay(words);
}
function gunCease() {
  if (GUN.on) cmdSay('CEASE FIRE');
  GUN.on = false;
  GUN.coax = false;
  GUN.shots = 0;
}
const gunPlayer = () => camMode == 1 && STATION.stn === 2;
CMD_ORD.push(
  ['GUNNER - AP - FIRE (where you look)', () => gunCommand('AP')],
  ['GUNNER - HE - FIRE (where you look)', () => gunCommand('HE')],
  ['GUNNER - SMOKE - FIRE (where you look)', () => gunCommand('SMK')],
  ['GUNNER - COAX - TROOPS - FIRE (where you look)', () => gunCommand('COAX')],
  ['UP TWO', () => gunCorrect(0, 2, 'UP TWO')],
  ['DOWN TWO', () => gunCorrect(0, -2, 'DOWN TWO')],
  ['LEFT TWO', () => gunCorrect(-2, 0, 'LEFT TWO')],
  ['RIGHT TWO', () => gunCorrect(2, 0, 'RIGHT TWO')],
  ['FIRE AGAIN', () => (GUN.on ? ((GUN.shots = 1), cmdSay('FIRE')) : cmdSay('NO FIRE COMMAND GIVEN'))],
  ['CEASE FIRE', () => gunCease()],
);
/* the AI gunner, each frame (before the in-game gun's own step): the bearing and the elevation for the target, the in-game gun fired
   when laid and loaded */
function gunAI(dt) {
  gunCross();
  if (!GUN.on || gunPlayer()) return;
  const T = GUN.T,
    d = T.clone().sub(g75Muzzle(new THREE.Vector3())) /* from the muzzle: the angle of sight to the target */;
  const qi = q.clone().invert(),
    mi = TANK.MQ.clone().invert(),
    L = d.clone().applyQuaternion(qi).applyQuaternion(mi) /* the model's frame: nose +x, up +y, right +z */,
    hz = Math.hypot(L.x, L.z),
    sup = GUN.coax ? Math.atan((9.81 * hz) / (2 * 853 * 853)) : gunRange(GUN.ammo, Math.hypot(d.x, d.z));
  const tr = Math.atan2(-L.z, L.x) - GUN.cx * MIL,
    elH = Math.atan2(L.y, hz) + sup + GUN.cy * MIL,
    elWd = Math.atan2(d.y, Math.hypot(d.x, d.z)) + sup + GUN.cy * MIL;
  G75.trD = tr;
  G75.elW = G75.stab ? elWd : elH;
  const want = Math.max(-12 * D2R_, Math.min(25 * D2R_, G75.stab ? G75.elW - DRV.pitch : G75.elW)),
    dTr = Math.abs(((tr - TANK.trav + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  GUN.laid = dTr < 0.6 * MIL && Math.abs(want - TANK.elev) < 0.6 * MIL;
  if (!GUN.laid) return;
  if (GUN.coax) {
    /* bursts: two seconds on, one off */
    GUN.burst = (GUN.burst + dt) % 3;
    G75.coax.on = GUN.burst < 2;
    return;
  }
  if (GUN.shots > 0 && G75.loaded === GUN.ammo && g75Fire()) {
    GUN.shots--;
    say75('GUNNER', 'ON THE WAY');
  }
}
/* the commander's cross: the middle of his view while the orders are open at station 1 */
function gunCross() {
  if (!GUN.xh) {
    const e = document.createElement('div');
    e.style.cssText = 'position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:none;z-index:6;display:none;background:linear-gradient(#ffd27a,#ffd27a) center/2px 100% no-repeat,linear-gradient(#ffd27a,#ffd27a) center/100% 2px no-repeat;opacity:.85';
    document.body.appendChild(e);
    GUN.xh = e;
  }
  const on = CMD.menu && camMode == 1 && STATION.stn === 1 && !(TANK.STN[1][STATION.sub] || {}).map;
  GUN.xh.style.display = on ? 'block' : 'none';
}
/* var, not const: the game's reset runs once as the page loads, before this piece is read (GUN is then still undefined) */
function gunReset() {
  if (GUN) Object.assign(GUN, { on: false, coax: false, shots: 0, T: null });
}
