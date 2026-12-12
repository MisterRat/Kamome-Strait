/* HITS AND DAMAGE (PLAN_M4A3_Sherman_Tank 8; T5): what strikes her and what it does. Every enemy weapon that reaches her calls
   tdHit(p, dir, kind): p the point struck (world), dir the way the round was going, kind the weapon ('at' an anti-tank in-game gun, 'gun37'
   a light tank's, 'charge' a satchel charge or a mine under a track, 'mortar' a bomb landing on or beside her, 'bullet' small arms).
   The face struck is found in her own frame (front, side, rear, top; the hull or the turret). TDMG.R: the real figures (Hardcore),
   the game half as hard (figs, below): the enemy's guns by their penetration against her armour at the angle struck; the rest a chance
   per face. A hit that does not get through rings on the armour (the crew shaken: a moment's
   shake). One that gets through damages one part behind it:
     crew      a man at a station is hit: his station is slower (the AI) or, the player's own, taken over by the AI
     gun       the main in-game gun is out of action
     ring      the turret ring jammed: the turret traverses only by hand, slowly
     radio     the radio is out (no radio orders)
     engine    the engine stops and will not restart
     fire      a fire inside (its own chance, TDMG.F.fire): X works the fixed extinguishers (two goes); not out in TDMG.F.FIRE_T s and
               the crew must bail out
     track     (from the sides, a charge or a mine) a thrown track: she cannot move
   J twice (or the pause menu) bails the crew out. In the drills (TDMG.practice) a hit is only counted. */
/* THE FIGHTING FIGURES (the user's rule, 2026-12-03): Hardcore is ALWAYS realistic, as near the real figures as the sources allow;
   the game is half as hard, and is adjusted from there. figs() turns a table of [real, how, game] into one whose values are the real
   ones with Hardcore on and the game's without it: how '*' the game's is the real times FIG.GAME (the enemy's chances: half),
   '/' the real divided by it (the enemy's times and errors: twice as long, twice as wide), '=' the same in both (physics: a muzzle
   speed, a range at which the enemy opens fire); a third entry, if given, is the game's own value (adjusted by hand). The player's
   side (her own gun, armour, crew) is the real thing in both: only the enemy is made easier. */
var FIG = { GAME: 0.5 };
function figs(o) {
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    if (Array.isArray(v)) {
      const [real, how, game] = v;
      Object.defineProperty(r, k, {
        enumerable: true,
        get: () => (FM.on ? real : game !== undefined ? game : how === '*' ? real * FIG.GAME : how === '/' ? real / FIG.GAME : real),
      });
    } else r[k] = v && typeof v === 'object' ? figs(v) : v;
  }
  return r;
}
var TDMG = {
  /* the enemy's guns: what they get through, from the armour and the angle the round strikes it (tdPlate), not a set chance.
     pen: mm of plate at the muzzle, struck square, falling by e^(-range/fall) (fitted to the published figures); a round gets through
     when its penetration (scattered about it by PEN_SD) beats the plate's thickness along the round's path; past 70 deg from square it
     glances off. The game halves each chance (FIG.GAME).
       at       Type 1 47 mm anti-tank gun, APHE: 76 mm at 230 m and 70 mm at 460 m, struck square (US intelligence, TM-E 30-480)
       chiha47  the Shinhoto Chi-Ha's Type 1 47 mm tank gun: the same round from a shorter barrel (810 m/s): a little less
       hago37   the Ha-Go's Type 98 37 mm with the Type 1 AP: about 40 mm at 500 m
     The rest have no armour-piercing round, so a chance per face (sources: the Okinawa action reports, the tank-hunter studies):
       charge   a satchel charge or a lunge mine set against her, or an anti-tank mine (the many improvised from aerial bombs) under a
                track: the track nearly always goes; the engine deck's 19.5 mm (top) seldom holds a charge laid on it
       mortar   a bomb bursting on her deck (81, 90 mm and the big spigot mortars): the deck's 19.5 mm sometimes gives
       bullet   small arms: never (they ring on her) */
  R: figs({
    at: { pen: 80, fall: 3500 },
    chiha47: { pen: 75, fall: 3500 },
    hago37: { pen: 46, fall: 3500 },
    charge: { front: 0.1, side: 0.4, rear: 0.5, top: 0.8, turretFront: 0.05, turretSide: 0.3, track: 0.9 },
    mortar: { top: 0.35 },
    bullet: {},
  }),
  /* her armour (the M4A3(75)W: the spec sheet in References/M4A3, afvdatabase): mm, and the plate's outward normal in her frame
     (nose +x, up +y). The glacis 63.5 mm at 47 deg; the cast nose (the differential housing) 63.5-108 mm rounded, its thinner part
     63.5 mm about 25 deg below level; the hull sides 38.1 mm upright (the sponsons; the tracks and bogies below them); the rear 38.1 mm
     at 10 deg; the hull roof and engine deck 19.5 mm; the turret's mantlet and gun shield 88.9 mm; its cast sides and rear 51 mm */
  ARM: {
    glacis: { t: 63.5, n: [0.682, 0.731, 0] },
    nose: { t: 63.5, n: [0.906, -0.423, 0] },
    side: { t: 38.1 },
    rear: { t: 38.1, n: [-0.985, 0.174, 0] },
    top: { t: 19.5, n: [0, 1, 0] },
    mantlet: { t: 88.9 },
    turret: { t: 51 },
  },
  PEN_SD: 0.07 /* a round's penetration scatters by this fraction (one standard deviation) */,
  /* what a penetration damages: weights. A fire is its own chance: with the M4A3(75)W's wet stowage about 10-15% of penetrations set
     her alight (60-80% in the dry-stowage Shermans: the US Ordnance studies) */
  PART: { crew: 4, gun: 1, ring: 1, radio: 1, engine: 2 },
  F: figs({
    fire: [0.15, '*'] /* a fire from a penetration */,
    FIRE_T: [20, '/'] /* s to put a fire out before she must be abandoned */,
    extP: [0.4, '=', 0.7] /* the fixed CO2 bottles put an ammunition fire out (poorly: the Ordnance trials); the game's, 0.7 */,
  }),
  EXT: 2 /* the fixed extinguishers: two goes */,
  practice: false,
  hits: 0,
  pens: 0,
  crew: 5,
  gun: false,
  ring: false,
  radio: false,
  eng: false,
  track: false,
  fire: 0 /* seconds burning (0: none) */,
  ext: 2,
  out: false /* the crew have bailed out */,
  bailT: 0,
  shake: 0,
  log: [],
};
function tdReset() {
  if (!TDMG) return;
  Object.assign(TDMG, { practice: false, hits: 0, pens: 0, crew: 5, gun: false, ring: false, radio: false, eng: false, track: false, fire: 0, ext: TDMG.EXT, out: false, bailT: 0, shake: 0 });
  TDMG.log.length = 0;
}
/* the face struck: the point in her own frame (nose +x, up +y, right +z), and the way the round came */
function tdLocal(p, dir) {
  const qi = q.clone().invert(),
    mi = TANK.MQ.clone().invert();
  return [p.clone().sub(pos).applyQuaternion(qi).applyQuaternion(mi), dir.clone().applyQuaternion(qi).applyQuaternion(mi).normalize()];
}
/* the face struck, from the point L and the way d in a tank's own frame */
function tdFaceL(L, d) {
  const tur = L.y > 1.9;
  if (d.y < -0.6) return 'top';
  const fx = -d.x,
    fz = Math.abs(d.z);
  if (fx > fz) return tur ? 'turretFront' : 'front';
  if (-fx > fz) return tur ? 'turretSide' : 'rear';
  return tur ? 'turretSide' : 'side';
}
function tdFace(p, dir) {
  const [L, d] = tdLocal(p, dir);
  return tdFaceL(L, d);
}
/* the chance a round of penetration pen (mm) gets through where it strikes: the plate there (TDMG.ARM), its thickness along the
   round's path, the glance past 70 deg, the round's scatter. L, d in the tank's own frame (tdPenL: any M4A3 hull, hers or another's) */
function tdPenL(L, d, pen) {
  const A = TDMG.ARM,
    tur = L.y > 1.9,
    face = tdFaceL(L, d);
  let pl, n;
  if (face === 'top') (pl = A.top), (n = A.top.n);
  else if (tur) {
    /* the turret's cast walls: their normal straight out from its ring; the mantlet and shield across its front */
    const rx = L.x - M4A3.K.TX,
      r = Math.hypot(rx, L.z) || 1;
    n = [rx / r, 0, L.z / r];
    pl = n[0] > 0.7 ? A.mantlet : A.turret;
  } else if (face === 'front') (pl = L.y < 1.05 ? A.nose : A.glacis), (n = pl.n);
  else if (face === 'rear') (pl = A.rear), (n = A.rear.n);
  else (pl = A.side), (n = [0, 0, Math.sign(L.z) || 1]);
  const c = -(d.x * n[0] + d.y * n[1] + d.z * n[2]);
  if (c < 0.34) return 0 /* it glances off */;
  const te = pl.t / c,
    z = (pen - te) / (pen * TDMG.PEN_SD);
  return 1 / (1 + Math.exp(-1.7 * z)) /* the normal curve's cumulative, near enough */;
}
function tdPen(p, dir, pen) {
  const [L, d] = tdLocal(p, dir);
  return tdPenL(L, d, pen);
}
/* WHAT THE ENEMY LAYS ON (the user's, 2026-12-03: not her alone): her and the other American vehicles with her, the platoon's four
   (PLT) and the M32 (REC), each with its place, heading and speed; the enemy's guns and tanks take the nearest they can see. A round
   that strikes one of the others is judged in its own (level) frame on the same armour (the M32B3 is an M4A3 hull, tdPenL), the game
   halving the chance as for her; one that gets through knocks it out: its crew bail out, and it burns (TDMG.F.fire) or smokes */
const US_Y = new THREE.Vector3(0, 1, 0);
function usTargets() {
  const L = [];
  if (!TDMG.out && !crashed) L.push({ me: true, p: pos, h: TANK.hdg, v: DRV.v, name: 'SIX-FOUR' });
  if (typeof PLT !== 'undefined' && PLT) for (const e of PLT.L) if (!e.dead) L.push({ e, p: e.g.position, h: e.h, v: e.v, name: e.name });
  if (typeof REC !== 'undefined' && REC && REC.e && !REC.e.dead) L.push({ e: REC.e, p: REC.e.g.position, h: REC.e.h, v: REC.e.v, name: 'M32' });
  return L;
}
function usLocal(u, P, dir) {
  const a = -(u.h + Math.PI / 2);
  return [P.clone().sub(u.p).applyAxisAngle(US_Y, a), dir.clone().applyAxisAngle(US_Y, a).normalize()];
}
/* is P inside one of them (its hull's box) */
function usOn(u, P) {
  const L = u.me ? tdLocal(P, US_Y)[0] : usLocal(u, P, US_Y)[0];
  return Math.abs(L.x) < 2.95 && Math.abs(L.z) < 1.32 && L.y > 0.2 && L.y < 2.75;
}
/* a round strikes one of them */
function usHit(u, P, dir, kind, range) {
  if (u.me) return tdHit(P, dir, kind, range);
  const R = TDMG.R[kind] || TDMG.R.bullet,
    [L, d] = usLocal(u, P, dir),
    ch = (R.pen ? tdPenL(L, d, R.pen * Math.exp(-(range || 0) / R.fall)) : R[tdFaceL(L, d)] || 0) * (FM.on ? 1 : FIG.GAME);
  if (kind !== 'bullet') SND.boom(P, 0.9);
  if (Math.random() >= ch || u.e.dead) return;
  u.e.dead = true;
  u.e.v = 0;
  u.e.burn = Math.random() < TDMG.F.fire ? 90 : 10 /* s of smoke: on fire, or only the smoke of the hit */;
  if (typeof iphSay === 'function') iphSay(u.name, u.name === 'M32' ? 'SIX-FOUR, RECOVERY IS HIT - WE ARE OUT. OUT' : 'SIX-FOUR, ' + u.name + ' IS HIT - WE ARE BAILING OUT. OUT', true);
}
/* a knocked-out one smokes (burns, if it caught fire) */
function usSmoke(e, dt) {
  if (!e.dead || !(e.burn > 0)) return;
  e.burn -= dt;
  if (Math.random() < dt * (e.burn > 10 ? 4 : 1.5)) fxAdd(e.g.position.clone().setY(e.g.position.y + 2.4), e.burn > 10 ? 0x2c2824 : 0x6a655c, 1.5, 8, 4, 0.7, false);
}
const tdSay = (t) => (typeof iphSay === 'function' ? iphSay('CREW', t) : note(t));
/* a hit: does it get through, and what does it do */
function tdHit(p, dir, kind, range) {
  if (TDMG.out || crashed) return;
  const R = TDMG.R[kind] || TDMG.R.bullet,
    face = tdFace(p, dir),
    G = FM.on ? 1 : FIG.GAME /* the game: every chance the enemy has, halved */;
  if (kind !== 'bullet') TDMG.hits++ /* hits taken (the missions' and drills' scores): shells, charges and mortar bombs; machine-gun fire rattling
     on her armour is not counted (the playthroughs found 70 in 40 s under two nests, the score's share gone before she moved) */;
  if (kind !== 'bullet') TDMG.shake = Math.max(TDMG.shake, 0.6) /* a shell's or a bomb's: the crew shaken. Bullets do not shake a 30-ton tank (the user's, 2026-12-12: under the MG nests the view twitched with every bullet) */;
  if (kind !== 'bullet') SND.boom(p, kind === 'mortar' ? 0.7 : 1);
  tdRing(kind !== 'bullet') /* the hit ringing on her armour (the voices piece) */;
  if (TDMG.practice) return void (kind !== 'bullet' && tdSay('HIT - ' + face.replace('turret', 'TURRET ').toUpperCase()));
  if (R.track && (face === 'side' || face === 'front' || face === 'rear') && Math.random() < R.track * G) return tdPart('track');
  const ch = (R.pen ? tdPen(p, dir, R.pen * Math.exp(-(range || 0) / R.fall)) : R[face] || 0) * G;
  if (Math.random() >= ch) return void (kind !== 'bullet' && tdSay('HIT - IT DID NOT GET THROUGH'));
  TDMG.pens++;
  if (Math.random() < TDMG.F.fire) tdPart('fire');
  let w = Math.random() * Object.values(TDMG.PART).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(TDMG.PART)) if ((w -= v) <= 0) return tdPart(k);
}
function tdPart(k) {
  const say = {
    crew: 'A MAN IS HIT',
    gun: 'THE GUN IS OUT OF ACTION',
    ring: 'THE TURRET IS JAMMED - TRAVERSING BY HAND',
    radio: 'THE RADIO IS OUT',
    engine: 'THE ENGINE HAS STOPPED',
    fire: 'FIRE! - X FOR THE EXTINGUISHERS',
    track: 'WE HAVE THROWN A TRACK',
  }[k];
  if (k === 'crew') TDMG.crew = Math.max(1, TDMG.crew - 1);
  else if (k === 'fire') TDMG.fire = TDMG.fire || 0.01;
  else if (k === 'engine') TDMG.eng = true;
  else TDMG[k] = true;
  TDMG.log.push(k);
  tdSay(say);
  note(say);
}
/* each frame: the fire, the effects on her (the gun, the turret, the engine: read where they act), the shake */
function tdStep(dt) {
  TDMG.shake = Math.max(0, TDMG.shake - dt * 1.5);
  /* Hardcore: a careless turn throws a track (a lateral hauled full at speed for more than a second) */
  if (FM.use('tracks') && !TDMG.track && Math.abs(DRV.v) > 6 && Math.max(DRV.latL || 0, DRV.latR || 0) > 0.9) {
    if ((TDMG.turnT = (TDMG.turnT || 0) + dt) > 1.2 && Math.random() < dt * 0.6) tdPart('track');
  } else TDMG.turnT = 0;
  if (TDMG.gun) G75.loaded = null;
  if (TDMG.eng) DRV.engine = false;
  if (TDMG.fire > 0 && !TDMG.out) {
    TDMG.fire += dt;
    if (Math.random() < dt * 3) fxAdd(pos.clone().add(TANK.toW(new THREE.Vector3(-1.8, 2.2, 0))), 0x3a3530, 1.5, 7, 3, 0.8, false);
    if (TDMG.fire > TDMG.F.FIRE_T) (tdSay('THE FIRE IS OUT OF HAND - ABANDON TANK!'), (TDMG.fire = TDMG.F.FIRE_T * 0.98));
  }
}
/* X: the fixed fire extinguishers (two goes) */
function tdExtinguish() {
  if (!TDMG.fire) return note('NO FIRE');
  if (TDMG.ext <= 0) return note('THE EXTINGUISHERS ARE EMPTY - BAIL OUT (J TWICE)');
  TDMG.ext--;
  if (Math.random() < TDMG.F.extP) (TDMG.fire = 0), tdSay('THE FIRE IS OUT');
  else tdSay('IT IS STILL BURNING');
}
/* J twice: bail out */
function tdBail() {
  if (TDMG.out || !started) return;
  if (IPH.t - TDMG.bailT > 3) return (TDMG.bailT = IPH.t), note('BAIL OUT? J AGAIN');
  TDMG.out = true;
  DRV.ai = null;
  CMD.on = false;
  NAV.on && NAV.off('THE CREW HAVE BAILED OUT');
  tdSay('ABANDON TANK - EVERYBODY OUT');
  note('THE CREW HAVE BAILED OUT');
  camMode = 0;
  sarmBail() /* out with their grease guns and grenades (the small arms piece) */;
}
/* the damage line in the driver's readout */
const tdText = () =>
  TDMG && (TDMG.log.length || TDMG.fire)
    ? ' &middot; <span style="color:#ff9a7a">' +
      [TDMG.fire ? 'FIRE' : '', TDMG.track ? 'TRACK THROWN' : '', TDMG.eng ? 'ENGINE OUT' : '', TDMG.gun ? 'GUN OUT' : '', TDMG.ring ? 'TURRET JAMMED' : '', TDMG.radio ? 'RADIO OUT' : '', TDMG.crew < 5 ? 'CREW ' + TDMG.crew + ' OF 5' : '', TDMG.out ? 'ABANDONED' : '']
        .filter(Boolean)
        .join(', ') +
      '</span>'
    : '';
