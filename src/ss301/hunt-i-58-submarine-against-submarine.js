/* =====================================================================================================================
   HUNT I-58 (PLAN_Roncador_SS-301 10.2; War Instructions 923): submarine against submarine. The enemy's I-58 (the world's: SUBS,
   patrolling her circle in the strait, coming to periscope depth to look, and firing four at any ship she finds within 5 km) is on
   patrol; ULTRA says she surfaces at night to charge her battery, about every half hour for ten minutes. At night Roncador hunts her:
   by sound (her diesels on the surface, her motors dived, about 5 km: a quiet boat), by the SJ radar when she is up (about 7 km), and
   by the TDC on her marks. The torpedoes are set for a ship's draught: against a dived boat they run over her, so catch her on the
   surface (as nearly every submarine sunk by a submarine in the war was). She hunts back: dived at periscope depth she may see Roncador
   and fire. Graded on sinking her, the time, and Roncador's damage.
   A stand-in (SH58) carries her for the sound and radar stations and the TDC: her mesh, course, speed and length.
   ===================================================================================================================== */
const SH58 = { on: false, s: null, prox: null, chargeT: 0, upT: 0, placed: false, t0: 0, ewarn: false };
SUB_MIS.push(['hunt', 'Hunt I-58', 'Night. ULTRA: the enemy submarine I-58 is on patrol in the strait and surfaces every half hour or so to charge her battery. Find her by sound and the SJ radar, track her on the TDC, and sink her while she is on the surface: torpedoes set for ships run over a dived boat. She hunts too.', 4]);
function shuntReset() {
  Object.assign(SH58, { on: false, s: null, prox: null, chargeT: 0, upT: 0, placed: false, t0: 0, ewarn: false });
  if (typeof SUBS !== 'undefined') SUBS.clear();
}
function shuntMission() {
  if (WX.time !== 'night') (SUBM.wx0 = WX.time), (WX.time = 'night'), WX.apply();
  SH58.on = true;
  Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 3, u: 3 * SUBP.KN, crs: 0, trim: 0 });
}
/* the extra contacts for the sound and radar stations: [stand-in, bearing, range, turns] */
function shuntContacts(radar) {
  const s = SH58.s;
  if (!SH58.on || !s || s.sunk || !SH58.prox) return [];
  const dx = s.p.x - pos.x,
    dz = s.p.z - pos.z,
    r = Math.hypot(dx, dz),
    sp = s.v.length();
  if (radar) return SUBP.d < 2.6 && s.d < 1 && r < 7000 && r > 300 ? [[SH58.prox, brgOf(dx, dz), r]] : [];
  return sp > 0.5 && r < (s.d < 1 ? 7000 : 4500) * (Math.abs(SUBP.u) / SUBP.KN > 6 ? 0.5 : 1) ? [[SH58.prox, brgOf(dx, dz), r, Math.round((sp / SUBP.KN) * 12)]] : [];
}
function shuntTick(dt) {
  if (SUBM.id !== 'hunt' || SUBM.done) return;
  const s = SUBS.i58();
  if (!s) return;
  SH58.s = s;
  if (!SH58.placed) {
    /* Roncador 9 km from her circle's middle, bow toward it */
    SH58.placed = true;
    const a = Math.random() * Math.PI * 2,
      x = s.c.x + Math.cos(a) * 9000,
      z = s.c.z + Math.sin(a) * 9000;
    pos.set(x, OCEAN.Y, z);
    SUB.hdg = -((brgOf(s.c.x - x, s.c.z - z) * Math.PI) / 180);
    q.setFromAxisAngle(SUB.YAX, SUB.hdg);
    SUBP.crs = subHdgDeg();
    SH58.prox = { m: s.m, len: 108.7, kind: 'sub', name: 'I-58', yw: s.yw, v: 0, t: { dead: false } };
    SH58.upT = 300 + Math.random() * 300;
    SH58.t0 = SUBM.t;
    subSay('ULTRA: I-58 PATROLS ABOUT ' + Math.round(Math.hypot(s.c.x - x, s.c.z - z) / 1852) + ' MILES BEARING ' + pad3(brgOf(s.c.x - x, s.c.z - z)) + ' FROM YOU. SHE SURFACES TO CHARGE ABOUT EVERY HALF HOUR', 'RADIO');
  }
  Object.assign(SH58.prox, { yw: s.yw, v: s.v.length() });
  /* her night routine: up to charge for ten minutes, then down for twenty to forty */
  if (!s.sunk && s.st !== 'attack' && s.st !== 'evade') {
    if (SH58.chargeT > 0) {
      s.dT = 0;
      s.upT = 999;
      if ((SH58.chargeT -= dt) <= 0) (s.dT = s.deep), (s.upT = 60), (SH58.upT = 1200 + Math.random() * 1200);
    } else if ((SH58.upT -= dt) <= 0) SH58.chargeT = 600;
  }
  /* Roncador's torpedoes against her: a ship's depth setting strikes her only on the surface */
  for (let i = STUBE.RUN.length - 1; i >= 0; i--) {
    const t = STUBE.RUN[i];
    if (!t.foe || t.r < 410 || s.sunk || s.d > 2) continue;
    if (SUBS.capsule(s, new THREE.Vector3(t.x, OCEAN.Y - 3, t.z)) > 1.2) continue;
    scene.remove(t.o);
    STUBE.RUN.splice(i, 1);
    fxAdd(new THREE.Vector3(t.x, OCEAN.Y + 6, t.z), 0xe9eef0, 6, 26, 3, 10, false);
    if (typeof SND !== 'undefined' && SND.boom) SND.boom(new THREE.Vector3(t.x, OCEAN.Y, t.z), 8);
    STUBE.hits++;
    if (Math.random() < (FM.on ? 0.06 : 0.03)) {
      subSay('A DUD: IT STRUCK HER AND DID NOT GO OFF', 'SOUND');
      continue;
    }
    SUBS.sink(s);
    SH58.prox.t.dead = true;
    subSay('TORPEDO HIT! I-58 IS GOING DOWN: BREAKING-UP NOISES AND A BIG SLICK', 'SOUND');
    subLog('Sank the enemy submarine I-58.');
    const tm = SUBM.t - SH58.t0;
    SUBM.done = true;
    subDebrief('Hunt I-58', 50 + drillMark(tm, 2400, 7200, 30) + (SUBP.dmg < 0.2 ? 20 : 0), ['I-58 sunk on the surface, ' + Math.round(tm / 60) + ' minutes into the hunt', STUBE.fired + ' torpedoes fired', 'Hull damage ' + Math.round(SUBP.dmg * 100) + '%']);
    return;
  }
  if (SUBM.t - SH58.t0 > 10800) {
    SUBM.done = true;
    subDebrief('Hunt I-58', 10, ['Three hours and she is still out there: the hunt is called off']);
  }
}
