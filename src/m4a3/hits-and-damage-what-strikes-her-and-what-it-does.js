/* HITS AND DAMAGE (PLAN_M4A3_Sherman_Tank 8; T5): what strikes her and what it does. Every enemy weapon that reaches her calls
   tdHit(p, dir, kind): p the point struck (world), dir the way the round was going, kind the weapon ('at' an anti-tank in-game gun, 'gun37'
   a light tank's, 'charge' a satchel charge or a mine under a track, 'mortar' a bomb landing on or beside her, 'bullet' small arms).
   The face struck is found in her own frame (front, side, rear, top; the hull or the turret). TDMG.R, the game settings in one place
   (the user's, 2026-11-26: generic settings first, the real figures later): for each kind the chance that a hit on each face gets
   through, and how that falls off with the range. A hit that does not get through rings on the armour (the crew shaken: a moment's
   shake). One that gets through damages one part behind it:
     crew      a man at a station is hit: his station is slower (the AI) or, the player's own, taken over by the AI
     gun       the main in-game gun is out of action
     ring      the turret ring jammed: the turret traverses only by hand, slowly
     radio     the radio is out (no radio orders)
     engine    the engine stops and will not restart
     fire      a fire inside: X works the fixed extinguishers (two goes); not out in TDMG.FIRE_T seconds and the crew must bail out
     track     (from the sides, a charge or a mine) a thrown track: she cannot move
   J twice (or the pause menu) bails the crew out. In the drills (TDMG.practice) a hit is only counted. */
var TDMG = {
  R: {
    /* chance a hit gets through, per face: game settings */
    at: { front: 0.05, side: 0.6, rear: 0.75, top: 0.5, turretFront: 0.05, turretSide: 0.45, falloff: 900 /* m: the chance halves by then */ },
    gun37: { front: 0, side: 0.15, rear: 0.25, top: 0.1, turretFront: 0, turretSide: 0.1, falloff: 300 },
    charge: { front: 0, side: 0, rear: 0.2, top: 0.3, turretFront: 0, turretSide: 0, falloff: 1e9, track: 0.85 },
    mortar: { front: 0, side: 0, rear: 0, top: 0.08, turretFront: 0, turretSide: 0, falloff: 1e9 },
    bullet: { front: 0, side: 0, rear: 0, top: 0, turretFront: 0, turretSide: 0, falloff: 1e9 },
  },
  /* what a penetration damages: weights (game settings) */
  PART: { crew: 3, gun: 1, ring: 1, radio: 1, engine: 2, fire: 2 },
  FIRE_T: 25 /* s to put a fire out before she must be abandoned */,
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
function tdFace(p, dir) {
  const qi = q.clone().invert(),
    mi = TANK.MQ.clone().invert(),
    L = p.clone().sub(pos).applyQuaternion(qi).applyQuaternion(mi),
    d = dir.clone().applyQuaternion(qi).applyQuaternion(mi).normalize(),
    tur = L.y > 1.9;
  if (d.y < -0.6) return 'top';
  const fx = -d.x,
    fz = Math.abs(d.z);
  if (fx > fz) return tur ? 'turretFront' : 'front';
  if (-fx > fz) return tur ? 'turretSide' : 'rear';
  return tur ? 'turretSide' : 'side';
}
const tdSay = (t) => (typeof iphSay === 'function' ? iphSay('CREW', t) : note(t));
/* a hit: does it get through, and what does it do */
function tdHit(p, dir, kind, range) {
  if (TDMG.out || crashed) return;
  const R = TDMG.R[kind] || TDMG.R.bullet,
    face = tdFace(p, dir);
  if (kind !== 'bullet') TDMG.hits++ /* hits taken (the missions' and drills' scores): shells, charges and mortar bombs; machine-gun fire rattling
     on her armour is not counted (the playthroughs found 70 in 40 s under two nests, the score's share gone before she moved) */;
  TDMG.shake = Math.max(TDMG.shake, kind === 'bullet' ? 0.05 : 0.6);
  if (kind !== 'bullet') SND.boom(p, kind === 'mortar' ? 0.7 : 1);
  tdRing(kind !== 'bullet') /* the hit ringing on her armour (the voices piece) */;
  if (TDMG.practice) return void (kind !== 'bullet' && tdSay('HIT - ' + face.replace('turret', 'TURRET ').toUpperCase()));
  if (R.track && (face === 'side' || face === 'front' || face === 'rear') && Math.random() < R.track) return tdPart('track');
  const ch = (R[face] || 0) * Math.pow(0.5, (range || 0) / R.falloff);
  if (Math.random() >= ch) return void (kind !== 'bullet' && tdSay('HIT - IT DID NOT GET THROUGH'));
  TDMG.pens++;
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
    if (TDMG.fire > TDMG.FIRE_T) (tdSay('THE FIRE IS OUT OF HAND - ABANDON TANK!'), (TDMG.fire = TDMG.FIRE_T * 0.98));
  }
}
/* X: the fixed fire extinguishers (two goes) */
function tdExtinguish() {
  if (!TDMG.fire) return note('NO FIRE');
  if (TDMG.ext <= 0) return note('THE EXTINGUISHERS ARE EMPTY - BAIL OUT (J TWICE)');
  TDMG.ext--;
  if (Math.random() < 0.7) (TDMG.fire = 0), tdSay('THE FIRE IS OUT');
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
