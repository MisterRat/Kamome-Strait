/* =====================================================================================================================
   RONCADOR'S MACHINERY (R1, PLAN_Roncador_SS-301 3 and 5.5-5.6): the hull in the water, her tanks, the planes, the diesels, the
   battery and the air. Every figure starts as the real one (Hardcore is always realistic); game mode is gentler only where the
   doctrine's limits hurt the player (the battery and the air last twice as long, the diving officer will not take her below test
   depth). Sources: NAVPERS 16160 The Fleet Type Submarine (1946) ch. 17-19 (the dive, the tanks, compensation); Current Doctrine,
   Submarines (USF 25(A), 1944) 2104 (the order of the dive) and 2501.8; War Instructions 1944 900 (speeds and the battery).
   SUBP is her state; subStep(h) one physics sub-step.

   THE NUMBERS
     Displacement 1,526 tons surfaced, 2,424 submerged: the main ballast tanks hold about 900 tons of sea. Surfaced, flooding them
     takes her down to decks awash and then under; the quick dive floods them in about 30 s with the vents open.
     Negative tank 7.51 t: flooded on the surface, ready to dive, so she goes down heavy; blown at the mark (15 ft short of ordered
     depth, or 80 ft on the way deeper) and vented. Bow buoyancy 31.69 t: blown to surface by the head.
     Speed: 20.25 kn flank on four engines (5,400 bhp), 8.75 kn submerged on the battery for about an hour, 2 kn for about 45 hours
     (WI 900): the battery holds about 2,040 kWh of propulsion at 8.75 kn (2,740 shp), and the boat's hotel load is about 21 kW.
     Turning: about 330 m across at full rudder surfaced, wider submerged.
     Test depth 400 ft (keel); the gauge reads the keel's depth. Periscope depth: about 60 ft keel (the periscope's head 4 ft up).
     High-pressure air: 3,000 psi in the banks; a full blow to the surface takes about 500 psi; the compressors put back about 60
     psi a minute on the surface.
   ===================================================================================================================== */
const SUBP = {
  FT: 0.3048,
  KN: 0.514444,
  DRAUGHT: 4.65 /* her keel below the waterline, surfaced (the blueprint) */,
  TEST: 400 /* test depth, ft (keel) */,
  /* the bells (the engine order telegraph): name, speed surfaced and submerged, kn */
  BELLS: [
    ['BACK FULL', -8, -5],
    ['BACK 2/3', -5, -3.5],
    ['BACK 1/3', -3, -2],
    ['STOP', 0, 0],
    ['AHEAD 1/3', 5, 2],
    ['AHEAD 2/3', 9, 4],
    ['AHEAD STANDARD', 14, 6],
    ['AHEAD FULL', 17, 7.5],
    ['AHEAD FLANK', 20.25, 8.75],
  ],
  bell: 3,
  u: 0 /* speed through the water, m/s, ahead + */,
  r: 0 /* rate of turn, rad/s (+ to starboard) */,
  rud: 0 /* rudder angle, deg (+ right) */,
  crs: 0 /* ordered course, deg true */,
  d: 0 /* depth of her waterline below the sea, m (0 surfaced): the keel gauge reads d + DRAUGHT */,
  vd: 0 /* rate of change of d, m/s (+ going down) */,
  pitch: 0 /* rad, bow up + */,
  dOrd: 0 /* ordered depth, ft (keel); 0 = surfaced */,
  mbt: 0 /* the main ballast tanks, 0 dry .. 1 flooded */,
  vents: false,
  neg: 1 /* the negative tank, flooded fraction (flooded on the surface, rigged for dive) */,
  bb: 0 /* bow buoyancy, flooded fraction */,
  trim: 0 /* tonnes heavy (+) or light (-) when she is fully down: what the trim pump works on */,
  blow: false /* the high-pressure air blowing the main ballast */,
  lpBlow: false /* the low-pressure blower finishing the blow on the surface */,
  air: 3000 /* high-pressure air, psi */,
  bat: 0.95 /* the battery's charge, 0..1 */,
  co2: 0.04 /* carbon dioxide in the boat's air, % */,
  eng: [true, true, true, true] /* the four diesels running (surfaced only) */,
  split: 0 /* engines on propulsion / on charge: 0 all four propulsion, 1: 3/1, 2: 2/2, 3: 1/3 */,
  bow: 0 /* bow planes, -1 full dive .. 1 full rise */,
  stern: 0 /* stern planes, -1 full dive (bow down) .. 1 full rise */,
  bowOut: false /* the bow planes rigged out (in on the surface) */,
  manual: false /* the player has the planes (the diving station); else the diving officer */,
  state: 'surf' /* 'surf', 'dive' (the dive under way), 'sub', 'surfacing' */,
  alarm: 0 /* the diving alarm's two blasts, seconds left */,
  aground: 0,
  dmg: 0 /* hull damage 0..1 (deep, grounding, collisions; R3 adds the charges) */,
  log: [] /* the diving officer's reports for the readout, [t, text] */,
  t: 0,
};
const subKeel = () => (SUBP.d + SUBP.DRAUGHT) / SUBP.FT /* the depth gauge, ft */;
const subUnder = () => SUBP.d > 1.5 /* the deck is under: she is down */;
const subGame = () => !FM.on /* game mode: the battery and the air last twice as long */;
function subSay(txt, who) {
  SUBP.log.unshift([SUBP.t, txt]);
  SUBP.log.length = Math.min(SUBP.log.length, 4);
  if (typeof note === 'function') note((who ? who + ': ' : '') + txt);
}
function subReset() {
  Object.assign(SUBP, { bell: 3, u: 0, r: 0, rud: 0, d: 0, vd: 0, pitch: 0, dOrd: 0, mbt: 0, vents: false, neg: 1, bb: 0, trim: 0.6, blow: false, lpBlow: false, air: 3000, bat: 0.95, co2: 0.04, split: 0, bow: 0, stern: 0, bowOut: false, manual: false, state: 'surf', alarm: 0, aground: 0, dmg: 0, t: 0, lost: 0, co2Warn: 0 });
  SUBP.eng = [true, true, true, true];
  SUBP.log.length = 0;
  SUBP.crs = subHdgDeg();
}
const subHdgDeg = () => ((((-SUB.hdg * 180) / Math.PI) % 360) + 360) % 360;
/* the engine order: one bell ahead (+1) or astern (-1) */
function subBell(k) {
  if (typeof SUBB !== 'undefined' && SUBB.moored) subUnmoor() /* the first bell takes in the lines */;
  const b = Math.max(0, Math.min(SUBP.BELLS.length - 1, SUBP.bell + k));
  if (b === SUBP.bell) return;
  SUBP.bell = b;
  if (typeof sndBell === 'function') sndBell();
  subSay(SUBP.BELLS[b][0], 'MANEUVERING ANSWERS');
}
/* the diving alarm: rig for dive and take her down to the ordered depth (periscope depth if none was ordered) */
function subDive(ft) {
  if (SUBP.state === 'dive' || SUBP.state === 'sub') return subOrdDepth(ft || SUBP.dOrd || 60);
  SUBP.dOrd = ft || 60;
  SUBP.state = 'dive';
  SUBP.alarm = 1.6;
  if (typeof sndAlarm === 'function') sndAlarm();
  SUBP.blow = SUBP.lpBlow = false;
  if (!FM.use('dive')) SUBP.vents = true /* game mode: the diving officer opens the vents himself */;
  SUBP.bowOut = true;
  SUBP.bow = -1;
  if (SUBP.bell < 6) SUBP.bell = 7 /* doctrine: the dive is made with way on (full) */;
  subSay('DIVE! DIVE! ' + (FM.use('dive') ? 'OPEN THE VENTS (V)' : 'VENTS OPEN, MAKE YOUR DEPTH ' + SUBP.dOrd + ' FEET'), 'OOD');
}
function subOrdDepth(ft) {
  if (SUBP.state === 'surf' || SUBP.state === 'surfacing') return subDive(ft);
  const lim = subGame() ? SUBP.TEST : 600;
  SUBP.dOrd = Math.max(40, Math.min(lim, ft));
  subSay('MAKE YOUR DEPTH ' + SUBP.dOrd + ' FEET', 'CONN');
}
/* surface: blow main ballast with the high-pressure air, then the low-pressure blower on the surface */
function subSurface() {
  if (SUBP.state === 'surf') return;
  if (SUBP.air < 150) return subSay('NOT ENOUGH HIGH-PRESSURE AIR TO BLOW', 'DIVING OFFICER');
  SUBP.state = 'surfacing';
  SUBP.vents = false;
  SUBP.blow = true;
  SUBP.dOrd = 0;
  SUBP.alarm = 0;
  subSay('SURFACE! SURFACE! SURFACE! BLOWING MAIN BALLAST', 'OOD');
}
/* engines: the split between propulsion and the battery charge, surfaced (B cycles it) */
function subSplit() {
  SUBP.split = (SUBP.split + 1) % 4;
  subSay(['ALL FOUR ENGINES ON PROPULSION', 'THREE ON PROPULSION, ONE ON CHARGE', 'TWO ON PROPULSION, TWO ON CHARGE', 'ONE ON PROPULSION, THREE ON CHARGE'][SUBP.split], 'MANEUVERING');
}
/* the diving officer: the planes and the pump to the ordered depth, at a sensible angle */
function subDO(h) {
  const P = SUBP,
    keel = subKeel(),
    err = P.dOrd - keel /* ft: + she must go deeper */,
    ua = Math.abs(P.u);
  /* the angle he wants: up to 8 deg down going deep (the quick dive), 5 up coming up, level at the depth */
  const pw = Math.max(-0.14, Math.min(0.09, -err * 0.004)),
    sDem = Math.max(-1, Math.min(1, (pw - P.pitch) * 7 - P.vd * 0.15)),
    bDem = P.bowOut ? Math.max(-1, Math.min(1, -err * 0.06 + P.vd * 1.2)) : 0;
  P.stern += Math.max(-h * 0.5, Math.min(h * 0.5, sDem - P.stern));
  P.bow += Math.max(-h * 0.5, Math.min(h * 0.5, bDem - P.bow));
  /* the trim: at slow speed the planes cannot hold her: he pumps to make her neutral (the trim pump, about a ton a minute) */
  if (P.state === 'sub' && Math.abs(err) < 8 && ua < 2.5 && Math.abs(P.vd) > 0.02) P.trim += Math.sign(-P.vd) * -h * (1 / 60);
  else if (P.state === 'sub' && Math.abs(P.trim) > 0.05) P.trim -= Math.sign(P.trim) * h * (1 / 60);
}
/* one physics sub-step of h seconds */
function subStep(h) {
  const P = SUBP;
  P.t += h;
  if (P.alarm > 0) P.alarm -= h;
  const under = P.mbt > 0.97,
    sea = typeof coastSea === 'function' ? coastSea() : OCEAN.Y;
  /* ---- the tanks ---- */
  if (P.vents && !P.blow && P.mbt < 1) P.mbt = Math.min(1, P.mbt + h / 30) /* about 30 s with the vents open */;
  if (P.blow) {
    const k = h / 18;
    if (P.mbt > 0.35 && P.air > 0) {
      P.mbt = Math.max(0.35, P.mbt - k);
      P.air -= k * 760 * (1 + subKeel() / 300) /* deeper costs more air */;
    }
    if (P.d < 1.6 && P.mbt <= 0.36) {
      P.blow = false;
      P.lpBlow = true;
      P.state = 'surf';
      P.neg = 1 /* flooded again, ready for the next dive */;
      P.bowOut = false;
      P.bow = P.stern = 0;
      P.vd = 0;
      subSay('SURFACED. LOW-PRESSURE BLOWER ON MAIN BALLAST', 'DIVING OFFICER');
    }
  }
  /* the blower finishes the blow: about 15 minutes (game mode: 7) */
  if (P.lpBlow) {
    P.mbt = Math.max(0, P.mbt - h * (0.35 / (subGame() ? 420 : 900)));
    if (P.mbt <= 0) (P.lpBlow = false), subSay('SECURE THE BLOWER: MAIN BALLAST DRY', 'DIVING OFFICER');
  }
  /* ---- the dive's sequence (the diving officer; Hardcore at the diving station: the player opens the vents, V) ---- */
  if (P.state === 'dive') {
    const keel = subKeel();
    if (keel > 45 && P.vents && P.mbt >= 1) {
      if (P.bell > 5) P.bell = 5 /* at 45 ft: slow to two-thirds */;
    }
    if (P.neg > 0 && (keel > P.dOrd - 15 || keel > 80)) {
      P.neg = 0 /* blow negative to the mark and vent it */;
      P.air -= 25;
      subSay('BLOW NEGATIVE TO THE MARK (THE DIVING TANK EMPTIED). NEGATIVE BLOWN AND VENTED', 'DIVING OFFICER');
    }
    if (keel > P.dOrd - 6 && P.neg <= 0) {
      P.state = 'sub';
      if (P.bell > 4) P.bell = 4 /* level off at one-third */;
      subSay('LEVEL AT ' + Math.round(keel) + ' FEET. ONE-THIRD SPEED. ' + (P.vents ? 'SHUT THE VENTS' : ''), 'DIVING OFFICER');
      if (!FM.use('dive')) P.vents = false;
    }
  }
  /* ---- speed: the bells, the engines surfaced, the battery under ---- */
  const B = SUBP.BELLS[P.bell],
    nProp = 4 - P.split,
    running = P.eng.filter(Boolean).length,
    surfMax = 20.25 * Math.cbrt(Math.min(nProp, running) / 4);
  let want = (under || P.d > 1 ? B[2] : Math.max(-8, Math.min(surfMax, B[1]))) * SUBP.KN;
  if ((under || P.d > 1) && P.bat <= 0.02) want = 0 /* a flat battery: no way on */;
  if (typeof DMGI !== 'undefined' && DMGI.motor > 0) want = Math.max(-2, Math.min(2.5, want / SUBP.KN)) * SUBP.KN /* a motor off the line */;
  P.u += (want - P.u) * Math.min(1, h / (P.u * want < 0 ? 40 : 75));
  /* ---- the helm: the helmsman steers the ordered course with up to 30 deg of rudder ---- */
  let e = P.crs - subHdgDeg();
  e = ((e + 540) % 360) - 180;
  const rw = Math.max(-30, Math.min(30, e * 1.6 - (P.r * 180) / Math.PI * 6));
  P.rud += Math.max(-h * 4.5, Math.min(h * 4.5, rw - P.rud)) /* the steering gear: about 7 s hard over to hard over */;
  const Rmin = under ? 260 : 165 /* m, the radius at full rudder (35 deg) */,
    rT = ((P.u / Rmin) * P.rud) / 35;
  P.r += (rT - P.r) * Math.min(1, h / 9);
  SUB.hdg -= P.r * h;
  /* ---- the vertical ---- */
  const wd = OCEAN.depthAt(pos.x, pos.z) /* the water under her */;
  if (!under) {
    /* surfaced or going down: she floats lower as the main ballast floods (decks awash at about two-thirds) */
    const dEq = 3.6 * P.mbt + (P.bb * 31.69) / 300;
    P.vd += (Math.max(-1.2, Math.min(1.2, (dEq - P.d) * 0.25)) - P.vd) * Math.min(1, h / 3);
    P.pitch += ((P.state === 'dive' ? -0.05 * P.mbt : 0) - P.pitch) * Math.min(1, h / 4);
  } else {
    /* down: her heaviness (the negative tank, the trim's error, bow buoyancy flooded, the blow) and the planes */
    const heavy = P.neg * 7.51 + P.trim + P.bb * 31.69 - (P.blow ? 60 : 0) + P.dmg * 40,
      sink = heavy * 0.028 /* m/s per tonne, against the hull's drag at slow speed */,
      ua = Math.abs(P.u),
      pT = P.stern * 0.16 * Math.min(1, ua / 2.2) /* the stern planes set her angle; they need way on */,
      bowLift = -P.bow * 0.05 * ua;
    P.pitch += (pT - P.pitch) * Math.min(1, h / 6);
    const vT = sink + bowLift - P.u * Math.sin(P.pitch);
    P.vd += (vT - P.vd) * Math.min(1, h / 5);
  }
  P.d += P.vd * h;
  if (P.d < 0 && !under) (P.d = 0), (P.vd = Math.max(0, P.vd));
  if (P.d < 0.4 && under && !P.blow) (P.d = Math.max(P.d, 0.4)), (P.vd = Math.max(0, P.vd)) /* she broaches, and settles back */;
  /* the bottom */
  const keelM = P.d + P.DRAUGHT;
  if (keelM > wd - 0.3) {
    P.d = wd - 0.3 - P.DRAUGHT;
    if (P.vd > 0.3 || Math.abs(P.u) > 1.5) (P.dmg = Math.min(1, P.dmg + 0.05 * Math.abs(P.u))), subSay('AGROUND! ALL STOP!', 'OOD'), (P.bell = 3);
    else if (!P.aground && under) subSay('ON THE BOTTOM, ' + Math.round(subKeel()) + ' FEET', 'DIVING OFFICER') /* settled gently: lying on the bottom */;
    P.vd = 0;
    P.u *= 0.9;
    P.aground = 1;
  } else P.aground = 0;
  /* too deep: past test depth the hull begins to give (Hardcore: crushed at about 1.5 times test depth) */
  const keel = subKeel();
  if (keel > SUBP.TEST + 50) P.dmg = Math.min(1, P.dmg + h * 0.002 * (keel - SUBP.TEST - 50) / 50);
  if (keel > SUBP.TEST * 1.5 && !P.lost) P.lost = 'crushed';
  /* ---- the battery, the engines, the air ---- */
  const g = subGame() ? 0.5 : 1;
  if (under || P.d > 1) {
    const kn = Math.abs(P.u) / SUBP.KN,
      kw = 2044 * Math.pow(kn / 8.75, 3) + 21;
    P.bat = Math.max(0, P.bat - (h * g * kw) / 2044 / 3600);
    P.co2 = Math.min(8, P.co2 + (h * g * 0.25) / 3600);
  } else {
    /* the engines: those on propulsion drive her, those on charge (and any spare) charge the battery; the compressors run */
    const kn = Math.abs(P.u) / SUBP.KN,
      prop = 4800 * Math.pow(kn / 20.25, 3),
      avail = running * 1200 - prop - 21,
      accept = 1400 * (P.bat < 0.8 ? 1 : 0.1 + (0.9 * (1 - P.bat)) / 0.2);
    if (avail > 0 && P.split > 0) P.bat = Math.min(1, P.bat + (h * Math.min(avail, accept, P.split * 1200)) / 2044 / 3600);
    P.co2 += (0.04 - P.co2) * Math.min(1, h / 120) /* the boat ventilated */;
    P.air = Math.min(3000, P.air + h);
  }
  if (P.co2 > 3 && !P.co2Warn) (P.co2Warn = 1), subSay('CARBON DIOXIDE OVER 3 PER CENT: THE MEN ARE SHORT OF BREATH', 'CHIEF OF THE BOAT');
  if (P.co2 < 2.5) P.co2Warn = 0;
  /* ---- the planes ---- */
  if (!P.manual) subDO(h);
  if (typeof DMGI !== 'undefined') {
    if (DMGI.planes > 0) P.stern = P.sternJam === undefined ? (P.sternJam = P.stern) : P.sternJam /* jammed where they were */;
    else P.sternJam = undefined;
  }
  /* her place: along her heading at her speed */
  fwd.set(-Math.sin(SUB.hdg), 0, -Math.cos(SUB.hdg));
  pos.addScaledVector(fwd, P.u * h);
  vel.copy(fwd).multiplyScalar(P.u);
  pos.y = sea - P.d;
  q.setFromAxisAngle(SUB.YAX, SUB.hdg);
}
