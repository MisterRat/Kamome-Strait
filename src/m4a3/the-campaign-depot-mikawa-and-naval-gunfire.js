/* THE CAMPAIGN, DEPOT MIKAWA AND NAVAL GUNFIRE (PLAN_M4A3_Sherman_Tank 12; T8).
     the campaign   the missions in order (1 to 12): the menu's Campaign line plays the next one; a mission won moves the front on (the
                    next one), lost it is played again. The crew keep their experience (each mission won: the loader a little quicker,
                    up to a fifth), and a man lost stays lost for the next mission unless a replacement comes (one a mission). Kept in
                    the browser's storage (store 'm4a3camp').
     mission 11     Depot Mikawa, the convoy depot on the west shore (FS cv1, x 1,749, z 26,354): round the south of the bay from
                    behind Tomari, two 47 mm, a dug-in Chi-Ha, two MG nests and a platoon in the compound, mines on the road; air support
                    and naval gunfire on call.
     naval gunfire  the commander's radio page: NAVAL GUNFIRE ON WHAT I LOOK AT: a destroyer off the west shore (AI) fires eight
                    rounds over twenty seconds, the first a minute after the call, walked onto the point (each salvo nearer); its rounds
                    knock out what they land on. One call at a time. NGF.S: the settings in one place (game settings).
     mission 12     Port Ugaki (FS.nav 'navjp', x 2,025, z 19,175), north up the neck from Depot Mikawa on the army's coral road
                    and over its causeway bridges, under the port's coast battery: a 47 mm, two MG nests and a dug-in Ha-Go along the
                    road, mines across it, a platoon in the base; the battery (COAST) knocked out; naval gunfire and air on call. (The
                    user chose, 2026-11-30, an LCM landing when I had said the base could not be reached by land; it can, by this road,
                    as the plan had it.) */
var NGF = {
  S: { delay: 60 /* s from the call to the first round */, n: 8, gap: 2.5 /* s between rounds */, err0: 90 /* m, the first round's miss */, errK: 0.6, errMin: 12, kill: 10 /* m: what a round lands within is knocked out */ },
  on: null,
};
function ngfCall(p) {
  if (NGF.on) return iphSay('NAVY', 'SIX-FOUR, WAIT - STILL FIRING YOUR LAST MISSION. OUT', true);
  NGF.on = { p: p.clone(), t: -NGF.S.delay, n: 0, err: NGF.S.err0 };
  iphSay('COMMANDER', 'NAVY, THIS IS TANK SIX-FOUR: FIRE MISSION, TARGET MARKED, OVER', true);
  iphSay('NAVY', 'SIX-FOUR, FIRE MISSION, ROUNDS IN ONE MINUTE. OUT', true);
}
function ngfStep(dt) {
  const F = NGF.on;
  if (!F || (F.t += dt) < 0) return;
  if (F.t < F.n * NGF.S.gap) return;
  const a = Math.random() * Math.PI * 2,
    x = F.p.x + Math.cos(a) * F.err * Math.random(),
    z = F.p.z + Math.sin(a) * F.err * Math.random(),
    P = new THREE.Vector3(x, BA.GH(x, z) + 0.5, z);
  explode(P.clone(), 12);
  fxAdd(P.clone(), 0x4a3e30, 5, 18, 3, 1.5, false);
  for (const t of T) if (!t.dead && t.c && t.side === 'jp' && t.c.distanceTo(P) < NGF.S.kill) damage(t, t.type === 'cave' ? 1e3 : 3);
  if (pos.distanceTo(P) < 6) tdHit(P.clone().setY(pos.y + 2.5), new THREE.Vector3(0, -1, 0), 'mortar', 0);
  F.err = Math.max(NGF.S.errMin, F.err * NGF.S.errK);
  if (++F.n === 1) iphSay('NAVY', 'SIX-FOUR, SHOT, OVER', true);
  if (F.n >= NGF.S.n) (NGF.on = null), iphSay('NAVY', 'SIX-FOUR, ROUNDS COMPLETE. OUT', true);
}
function ngfReset() {
  if (NGF) NGF.on = null;
}
CMD_ORD.push([
  'RADIO - NAVAL GUNFIRE ON WHAT I LOOK AT',
  () => {
    if (TDMG.radio) return note('THE RADIO IS OUT');
    const t = gunTarget();
    if (!t) return note('NO TARGET IN SIGHT - LOOK AT IT (THE CROSS)');
    ngfCall(t.p);
    CMD.last = 'RADIO - NAVAL GUNFIRE';
  },
]);
/* mission 11: Depot Mikawa */
TSPEC.m11 = {
  title: 'Mission 11: Depot Mikawa',
  what: 'The convoy depot on the west shore: round the south of the bay with two squads, past two 47 mm, a dug-in Chi-Ha and two MG nests, into the compound. Air support and naval gunfire on call (the radio).',
  set(M) {
    const D = FS.list.find((s) => s.id === 'cv1'),
      [dx, dz] = D ? [D.O.x, D.O.z] : [1749, 26354];
    M.d = [dx, dz];
    tPlace(dx + 1900, dz + 800, hWest + 0.3);
    M.guns = [
      [dx + 700, dz + 300],
      [dx + 500, dz + 600],
    ].map(([x, z]) => eatAdd(x, z, facing(x, z, pos.x, pos.z)));
    M.chiha = etkAdd('chiha', dx + 350, dz + 150, facing(dx + 350, dz + 150, pos.x, pos.z), true);
    M.nests = [
      [dx + 420, dz + 450],
      [dx + 250, dz - 50],
    ].map(([x, z]) => en5Cave(x, z, facing(x, z, pos.x, pos.z)));
    for (let i = 0; i < 6; i++) en5Mine(dx + 1100 - i * 12, dz + 520 + ((i * 17) % 24) - 12);
    M.jp = infSquad('jp', dx + 120, dz + 80, [], 12, facing(dx, dz, pos.x, pos.z));
    M.sq = [
      [pos.x + 20, pos.z - 80],
      [pos.x + 20, pos.z + 80],
    ].map(([x, z]) => infSquad('us', x, z, [[dx + 900, z < pos.z ? dz + 380 : dz + 620], [dx + 60, dz + 60]], 12, hWest));
    iphSay('BAKER SIX', 'SIX-FOUR, DEPOT MIKAWA. NAVAL GUNFIRE AND AIR ARE ON CALL. OUT', true);
  },
  goals: (M) => [['The 47 mm guns', M.guns.every((g) => g.t.dead)], ['The Chi-Ha', M.chiha.t.dead], ['The MG nests', M.nests.every((c) => c.t.dead)], ['The depot\'s platoon', !infAlive(M.jp).length], ['The squads in the depot', M.sq.some((s) => sqAt(s, M.d, 80))]],
  fail: (M) => M.sq.every((s) => !infAlive(s).length),
};
TMIS_LIST.push(['m11', TSPEC.m11.title, TSPEC.m11.what, 1]);
/* mission 12: Port Ugaki, up the neck on the coral road */
TSPEC.m12 = {
  title: 'Mission 12: Port Ugaki',
  what: 'North up the neck on the coral road, over its bridges and under the port\'s battery, into the IJN base: a 47 mm, MG nests, a dug-in Ha-Go and mines along the road. Naval gunfire and air on call.',
  set(M) {
    const U = FS.nav.find((q) => q.navy === 'jp'),
      [ux, uz] = U ? [U.O.x, U.O.z] : [2025, 19175],
      B = LAND.bridge(),
      at = B ? B.at : () => [2135, 21350],
      off = (k, dx) => {
        const [x, z] = at(k);
        return [x + dx, z];
      };
    M.p = [ux, uz];
    const [sx, sz] = at(432),
      [tx, tz] = at(470);
    tPlace(sx, sz, facing(sx, sz, tx, tz));
    const [gx, gz] = off(475, 45);
    M.gun = eatAdd(gx, gz, facing(gx, gz, sx, sz));
    M.nests = [off(458, -60), off(520, 60)].map(([x, z]) => en5Cave(x, z, facing(x, z, sx, sz)));
    const [hx, hz] = off(540, -40);
    M.hago = etkAdd('hago', hx, hz, facing(hx, hz, sx, sz), true);
    for (let i = -3; i <= 3; i++) {
      const [mx, mz] = off(463, i * 5);
      en5Mine(mx, mz);
    }
    M.jp = infSquad('jp', ux + 100, uz + 150, [], 12, facing(ux, uz, sx, sz));
    M.bat = (typeof COAST !== 'undefined' ? COAST.G : []).filter((g) => g.t && Math.hypot(g.t.c.x - ux, g.t.c.z - uz) < 3000);
    iphSay('BAKER SIX', 'SIX-FOUR, UP THE NECK INTO PORT UGAKI. THE BATTERY IS YOURS. NAVAL GUNFIRE AND AIR ARE ON CALL. OUT', true);
  },
  goals: (M) => [
    ['The 47 mm', M.gun.t.dead],
    ['The MG nests', M.nests.every((c) => c.t.dead)],
    ['The Ha-Go', M.hago.t.dead],
    ['The coast battery', M.bat.every((g) => g.t.dead)],
    ['In the base', near2([pos.x, pos.z], M.p, 200)],
  ],
};
TMIS_LIST.push(['m12', TSPEC.m12.title, TSPEC.m12.what, 1]);
/* the campaign */
const CAMP_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12'];
var CAMP = { i: 0, xp: 0, crew: 5, on: false };
function campLoad() {
  const s = store.get('m4a3camp', null);
  if (s && typeof s === 'object') Object.assign(CAMP, { i: s.i | 0, xp: s.xp | 0, crew: s.crew || 5 });
}
const campSave = () => store.set('m4a3camp', { i: CAMP.i, xp: CAMP.xp, crew: CAMP.crew });
campLoad();
/* a mission of the campaign has ended (the mission piece's tmisEnd) */
function campEnd(won) {
  if (!CAMP.on) return;
  CAMP.on = false;
  CAMP.crew = Math.min(5, TDMG.crew + 1) /* one replacement */;
  if (won) (CAMP.i = Math.min(CAMP_ORDER.length, CAMP.i + 1)), (CAMP.xp = Math.min(5, CAMP.xp + 1));
  campSave();
  iphSay('BAKER SIX', won ? (CAMP.i >= CAMP_ORDER.length ? 'SIX-FOUR, THE CAMPAIGN IS WON. OUT' : 'SIX-FOUR, THE FRONT MOVES ON: NEXT, ' + TSPECtitle(CAMP_ORDER[CAMP.i]).toUpperCase() + '. OUT') : 'SIX-FOUR, WE GO AGAIN. OUT', true);
}
const TSPECtitle = (id) => (TMIS_LIST.find((m) => m[0] === id) || ['', id])[1];
/* the crew's experience: the loader quicker (the in-game gun's loading time reads this) */
const campXP = () => (CAMP && CAMP.on ? 1 - 0.04 * CAMP.xp : 1);
TMIS_LIST.splice(1, 0, ['camp', 'Campaign: the next mission', 'The missions in order, the front moving on as each is won; the crew keep their experience and their losses (one replacement a mission). Kept in this browser.', 1]);
if (typeof menuBuild === 'function') menuBuild();
