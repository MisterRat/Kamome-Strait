/* =====================================================================================================================
   THE ATTACK (R2, PLAN_Roncador_SS-301 5.2-5.3, 5.7, 7.1): the periscopes, the Torpedo Data Computer and the torpedoes.
   THE PERISCOPES: No. 2, the attack scope, raised in about 6 s to its head 15.85 ft... its head 15.85 m over her waterline (the
   booklet's profile, raised); at periscope depth (60 ft keel) about 2.4 m of it shows. Low power 1.5x (about 32 deg), high power 6x
   (about 8 deg). A MARK takes the bearing on the line of sight and, on a ship within about 6,000 yd, the stadimeter's range (its
   error about 2% in high power, 5% in low, more at long range). Every second up is counted (the doctrine: under 30 s, two short looks better than one).
   THE TDC MK III: a position keeper and an angle solver (OP 1056). Own course and speed come in by themselves; the target's course,
   speed and range are the operator's setting, from the marks: the AI operator fits a straight track to the marked positions
   (marks 45 s apart give the speed, trusted fully after about three minutes); before that he works from the approach officer's angle on the bow and 8 knots. The
   generated bearing is checked against each new mark: within a degree, "the solution checks". The angle solver gives the gyro angle
   for the bow or the stern tubes (whichever turns less) for the selected torpedo's speed, and the run.
   THE TORPEDOES (1945): Mk 14 and Mk 23 steam, 46 kn for 4,500 yd, a wake; Mk 18 electric, 29 kn for 4,000 yd, no wake. The load:
   tubes 1-4 Mk 18, 5-6 Mk 23; aft 7-10 Mk 18; reloads 10 forward (8 Mk 18, 2 Mk 23), 4 aft (Mk 18): 24 in all. A salvo is spread
   over 120% of the target's length; one every 6 s. Duds in Hardcore at about 6% (1945: the exploders fixed, the Mk 18 still
   wayward), game mode 3%. Reloads by the AI crew: 7 minutes a tube in Hardcore, 3.5 in game mode.
   Bearings are true, degrees from north (-z) toward east (+x).
   ===================================================================================================================== */
const brgOf = (dx, dz) => ((((Math.atan2(dx, -dz) * 180) / Math.PI) % 360) + 360) % 360;
const angN = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const gss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5 /* about a standard normal */;
const TORPS = {
  mk14: { name: 'Mk 14', spd: 46 * 0.514444, run: 4500 * 0.9144, wakeless: false, dmg: 170 },
  mk23: { name: 'Mk 23', spd: 46 * 0.514444, run: 4500 * 0.9144, wakeless: false, dmg: 170 },
  mk18: { name: 'Mk 18', spd: 29 * 0.514444, run: 4000 * 0.9144, wakeless: true, dmg: 155 },
};
const SCOPE = { up: 0, want: 0, hi: false, exp: 0, expT: 0, total: 0, last: '' };
const STUBE = {
  T: [] /* 10 tubes: { ty, st: 'ready' | 'empty' | 'loading', t } */,
  rack: { f: [], a: [] },
  RUN: [],
  queue: [] /* the salvo's shots still to fire: [time, offset fraction] */,
  salvo: 3,
  fired: 0,
  hits: 0,
  log: [],
};
const TDC = { auto: true, obs: [], est: null, tgt: null, len: 137, ok: false, chk: null, aobGuess: null };
function tubesReset() {
  STUBE.T = ['mk18', 'mk18', 'mk18', 'mk18', 'mk23', 'mk23', 'mk18', 'mk18', 'mk18', 'mk18'].map((ty) => ({ ty, st: 'ready', t: 0 }));
  STUBE.rack = { f: ['mk18', 'mk18', 'mk18', 'mk18', 'mk18', 'mk18', 'mk18', 'mk18', 'mk23', 'mk23'], a: ['mk18', 'mk18', 'mk18', 'mk18'] };
  for (const t of STUBE.RUN) scene.remove(t.o);
  STUBE.RUN.length = 0;
  STUBE.queue.length = 0;
  STUBE.fired = STUBE.hits = 0;
  STUBE.log.length = 0;
  Object.assign(SCOPE, { up: 0, want: 0, hi: false, exp: 0, expT: 0, total: 0, last: '' });
  Object.assign(TDC, { auto: true, obs: [], est: null, tgt: null, len: 137, ok: false, chk: null, aobGuess: null });
}
/* the periscope's head: its height over her waterline now, and in the world */
const scopeH = () => 9.9 + (15.85 - 9.9) * SCOPE.up;
const scopeHead = (v) => SUB.toW(v.set(10.4, scopeH(), 0));
const scopeDry = () => SCOPE.up > 0.95 && SUBP.d - scopeH() < -0.3 /* its head is out of the water */;
const scopeBrg = () => (subHdgDeg() + (viewYaw * 180) / Math.PI + 360) % 360 /* true bearing of the line of sight */;
function scopeUpDown() {
  SCOPE.want = SCOPE.want ? 0 : 1;
  subSay(SCOPE.want ? 'UP SCOPE' : 'DOWN SCOPE', 'CAPTAIN');
}
/* MARK: the bearing on the line of sight, and the range by the stadimeter on a ship close to it */
function scopeMark() {
  if (!scopeDry()) return note(SCOPE.up < 0.95 ? 'THE SCOPE IS DOWN (R RAISES IT)' : 'THE HEAD IS UNDER WATER: COME UP TO PERISCOPE DEPTH');
  const b0 = scopeBrg(),
    tol = SCOPE.hi ? 2.5 : 5;
  let best = null,
    bd = 1e9;
  for (const s of SHIPPING.L) {
    if (!s.t || s.t.dead || s.m.visible === false) continue;
    const dx = s.m.position.x - pos.x,
      dz = s.m.position.z - pos.z,
      r = Math.hypot(dx, dz),
      e = Math.abs(angN(brgOf(dx, dz) - b0)),
      w = (Math.atan2(s.len / 2, r) * 180) / Math.PI;
    if (r < 14000 && e < tol + w && e < bd) (bd = e), (best = s);
  }
  if (!best) {
    SCOPE.last = 'BEARING ' + b0.toFixed(1) + ' - MARK. NOTHING ON IT';
    return note(SCOPE.last);
  }
  const s = best,
    dx = s.m.position.x - pos.x,
    dz = s.m.position.z - pos.z,
    r = Math.hypot(dx, dz),
    hc = FM.use('dive') || FM.on ? 1 : 0.5,
    bO = brgOf(dx, dz) + gss() * (SCOPE.hi ? 0.3 : 0.8) * hc,
    rO = r < 11000 ? r * (1 + gss() * (SCOPE.hi ? 0.02 : 0.05) * hc * (1 + r / 6000)) : null /* the stadimeter's error grows with the range */;
  if (TDC.tgt !== s) (TDC.tgt = s), (TDC.obs = []), (TDC.est = null), (TDC.len = s.len), (TDC.ok = false), (TDC.aobGuess = null);
  tdcObserve(bO, rO);
  SCOPE.last = 'BEARING ' + ((bO + 360) % 360).toFixed(1) + ' - MARK' + (rO ? '. RANGE ' + Math.round(rO / 0.9144 / 10) * 10 + ' - MARK' : '. NO RANGE (TOO FAR FOR THE STADIMETER)');
  note(SCOPE.last);
}
/* an observation into the TDC (the periscope's mark, the radar's range in R3): bearing deg true, range m or null */
function tdcObserve(b, r) {
  const own = { x: pos.x, z: pos.z },
    t = SUBP.t;
  /* the check: the generated bearing against the observed one */
  if (TDC.est) {
    const g = tdcGen();
    TDC.chk = { db: angN(b - g.b), dr: r ? (r - g.r) / g.r : null };
    TDC.ok = Math.abs(TDC.chk.db) < 1 && (TDC.chk.dr === null || Math.abs(TDC.chk.dr) < 0.06);
    subSay(TDC.ok ? 'THE SOLUTION CHECKS' : 'GENERATED BEARING ' + g.b.toFixed(1) + ': ' + Math.abs(TDC.chk.db).toFixed(1) + ' DEGREES OFF', 'TDC');
  }
  const rr = r || (TDC.est ? tdcGen().r : null);
  if (!rr) return;
  const rad = (b * Math.PI) / 180,
    x = own.x + Math.sin(rad) * rr,
    z = own.z - Math.cos(rad) * rr;
  TDC.obs.push({ t, x, z, r: !!r });
  if (TDC.obs.length > 8) TDC.obs.shift();
  if (TDC.auto) tdcFit();
}
/* the operator: a straight track through the marked positions (least squares); one mark: the approach officer's angle on the bow */
function tdcFit() {
  const O = TDC.obs.filter((o) => o.r),
    last = TDC.obs[TDC.obs.length - 1];
  if (!last) return;
  let vx, vz;
  if (O.length >= 2 && O[O.length - 1].t - O[0].t >= 45) {
    const n = O.length,
      mt = O.reduce((a, o) => a + o.t, 0) / n,
      mx = O.reduce((a, o) => a + o.x, 0) / n,
      mz = O.reduce((a, o) => a + o.z, 0) / n;
    let st = 0,
      sx = 0,
      sz = 0;
    for (const o of O) (st += (o.t - mt) ** 2), (sx += (o.t - mt) * (o.x - mx)), (sz += (o.t - mt) * (o.z - mz));
    vx = sx / st;
    vz = sz / st;
    /* a short track is not trusted yet: blend it with the first estimate (the angle on the bow) until about three minutes of marks */
    const w = Math.min(1, ((O[O.length - 1].t - O[0].t) / 180) ** 1.5);
    if (w < 1 && TDC.aobGuess !== null) {
      const v0 = 8 * SUBP.KN;
      vx = w * vx + (1 - w) * Math.cos(TDC.aobGuess) * v0;
      vz = w * vz + (1 - w) * -Math.sin(TDC.aobGuess) * v0;
    }
    TDC.est = { x: mx + vx * (SUBP.t - mt), z: mz + vz * (SUBP.t - mt), vx, vz };
    return;
  }
  /* one mark: the angle on the bow as the approach officer judges it (off by about 10 degrees in Hardcore, 5 in game mode), 8 kn */
  const s = TDC.tgt;
  if (!TDC.aobGuess && s) TDC.aobGuess = s.yw + (gss() * (FM.on ? 10 : 5) * Math.PI) / 180;
  const yw = TDC.aobGuess || 0,
    v = 8 * SUBP.KN;
  TDC.est = { x: last.x, z: last.z, vx: Math.cos(yw) * v, vz: -Math.sin(yw) * v };
}
/* the position keeper, each step: the believed target moves on */
function tdcStep(h) {
  if (TDC.est) (TDC.est.x += TDC.est.vx * h), (TDC.est.z += TDC.est.vz * h);
}
const tdcGen = () => {
  const e = TDC.est,
    dx = e.x - pos.x,
    dz = e.z - pos.z;
  return { b: brgOf(dx, dz), r: Math.hypot(dx, dz) };
};
/* the target's believed course and speed, and the angle on the bow (deg, + starboard) */
function tdcTrack() {
  const e = TDC.est;
  if (!e) return null;
  const spd = Math.hypot(e.vx, e.vz),
    crs = brgOf(e.vx, e.vz),
    g = tdcGen(),
    aob = angN(g.b + 180 - crs);
  return { crs, kn: spd / SUBP.KN, aob, b: g.b, r: g.r };
}
/* the angle solver: the gyro angle and run for a torpedo of type ty from the bow (end 1) or stern (-1), aimed off along the track */
function tdcSolve(end, ty, off) {
  const e = TDC.est;
  if (!e) return null;
  const S = TORPS[ty].spd,
    f = subFwd(new THREE.Vector3()),
    lx = pos.x + f.x * 44 * end,
    lz = pos.z + f.z * 44 * end,
    sp = Math.hypot(e.vx, e.vz) || 1e-6,
    ox = e.x + (e.vx / sp) * TDC.len * off,
    oz = e.z + (e.vz / sp) * TDC.len * off,
    Dx = ox - lx,
    Dz = oz - lz,
    a = e.vx * e.vx + e.vz * e.vz - S * S,
    b = 2 * (Dx * e.vx + Dz * e.vz),
    c = Dx * Dx + Dz * Dz,
    disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const tau = (-b - Math.sqrt(disc)) / (2 * a);
  if (!(tau > 0)) return null;
  const ax = ox + e.vx * tau,
    az = oz + e.vz * tau,
    brg = brgOf(ax - lx, az - lz),
    gyro = angN(brg - subHdgDeg() - (end < 0 ? 180 : 0)),
    track = Math.abs(angN(brg + 180 - brgOf(e.vx, e.vz)));
  return { lx, lz, brg, gyro, run: S * tau, track, ok: S * tau < TORPS[ty].run * 0.97 };
}
/* the end to fire from (whichever turns less, with ready tubes) and its first ready tube's type */
function tdcEnd() {
  const fr = STUBE.T.slice(0, 6).filter((t) => t.st === 'ready'),
    ar = STUBE.T.slice(6).filter((t) => t.st === 'ready'),
    sb = fr.length && tdcSolve(1, fr[0].ty, 0),
    ss = ar.length && tdcSolve(-1, ar[0].ty, 0);
  if (sb && (!ss || Math.abs(sb.gyro) <= Math.abs(ss.gyro))) return { end: 1, ty: fr[0].ty, s: sb, n: fr.length };
  if (ss) return { end: -1, ty: ar[0].ty, s: ss, n: ar.length };
  return null;
}
/* FIRE: the salvo spread over 120% of the target's length, one torpedo every 6 s */
function tdcFire() {
  if (STUBE.queue.length) return note('THE SALVO IS STILL GOING');
  if (!TDC.est) return note('NO SOLUTION: MARK THE TARGET FIRST');
  const E = tdcEnd();
  if (!E) return note('NO TUBE CAN REACH HER: NO READY TUBES, OR NO SOLUTION');
  if (SUBP.d > 22) return note('TOO DEEP TO FIRE: COME TO PERISCOPE DEPTH');
  if (!E.s.ok) return note('NO: THE RUN (' + Math.round(E.s.run / 0.9144) + ' YD) IS BEYOND THE ' + TORPS[E.ty].name + "'S REACH. CLOSE HER");
  const n = Math.min(STUBE.salvo, E.n);
  for (let i = 0; i < n; i++) STUBE.queue.push([SUBP.t + i * 6, n === 1 ? 0 : -0.6 + (1.2 * i) / (n - 1), E.end]);
  subSay('FIRE ' + n + (E.end > 0 ? ' FORWARD' : ' AFT') + ', SPREAD 120% OF HER LENGTH. GYRO ' + Math.round(E.s.gyro) + ', RUN ' + Math.round(E.s.run / 0.9144) + ' YARDS', 'CAPTAIN');
}
function tubeShot(off, end) {
  const k = STUBE.T.findIndex((t, i) => t.st === 'ready' && (end > 0 ? i < 6 : i >= 6));
  if (k < 0) return;
  const tb = STUBE.T[k],
    ty = TORPS[tb.ty],
    s = tdcSolve(end, tb.ty, off);
  if (!s) return note('TUBE ' + (k + 1) + ': NO SOLUTION, NOT FIRED');
  tb.st = 'empty';
  const yw0 = SUB.hdg + Math.PI / 2 + (end < 0 ? Math.PI : 0),
    tyw = Math.atan2(Math.cos((s.brg * Math.PI) / 180), Math.sin((s.brg * Math.PI) / 180)) /* bearing into the runner's yaw */,
    dud = (FM.on ? 0.06 : 0.03) * (tb.ty === 'mk18' ? 1.2 : 1);
  SITE.torps.fire(STUBE.RUN, s.lx, s.lz, yw0, {
    spd: ty.spd,
    run: ty.run,
    wakeless: ty.wakeless,
    foe: true,
    tyw,
    reach: 30,
    arm: 410,
    dud,
    dmg: ty.dmg,
    onEnd: (t, what, ship) => {
      if (what === 'hit') {
        STUBE.hits++;
        if (ship && ship.esc && ship.dead) SASW.kills++;
        if (ship && ship.dead) subSunk(ship);
        subAswAlarm(t.fx, t.fz, 'TORPEDO HIT: THE ESCORTS WILL BE COMING');
      }
      const m = { hit: 'TORPEDO HIT! ' + (ship ? (ship.dead ? 'SHE IS GOING DOWN' : 'SHE IS HURT') : ''), dud: 'A DUD: IT STRUCK AND DID NOT GO OFF', 'run out': 'A TORPEDO RAN OUT: A MISS' }[what];
      STUBE.log.unshift(m);
      subSay(m, 'SOUND');
    },
  });
  STUBE.RUN[STUBE.RUN.length - 1].fx = pos.x /* where she fired from: the wake leads back to it */;
  STUBE.RUN[STUBE.RUN.length - 1].fz = pos.z;
  STUBE.fired++;
  sndTube();
  subSay('TUBE ' + (k + 1) + ' FIRED (' + ty.name + '), GYRO ' + Math.round(s.gyro), 'TORPEDO ROOM');
  /* the boat gets light by the torpedo's weight: the diving officer floods to hold her (in Hardcore at the planes, you) */
  SUBP.trim -= 1.0;
}
/* each step: the scope's motion and exposure, the salvo, the torpedoes running, the reloads */
function attackStep(h) {
  SCOPE.up += Math.max(-h / 6, Math.min(h / 6, SCOPE.want - SCOPE.up));
  const showing = SCOPE.up > 0.3 && SUBP.d - scopeH() < -0.3;
  if (showing) {
    SCOPE.exp += h;
    SCOPE.total += h;
    if (SCOPE.exp > 30 && SCOPE.exp - h <= 30) subSay('THE SCOPE HAS BEEN UP THIRTY SECONDS', 'ASSISTANT APPROACH OFFICER');
  } else SCOPE.exp = 0;
  tdcStep(h);
  while (STUBE.queue.length && STUBE.queue[0][0] <= SUBP.t) {
    const [, off, end] = STUBE.queue.shift();
    tubeShot(off, end);
  }
  if (STUBE.RUN.length) SITE.torps.step(STUBE.RUN, h);
  /* the reloads: one tube at a time in each room, from that room's racks */
  const T_LOAD = FM.on ? 420 : 210;
  for (const [i0, i1, rk] of [[0, 6, 'f'], [6, 10, 'a']]) {
    const room = STUBE.T.slice(i0, i1),
      busy = room.find((t) => t.st === 'loading');
    if (busy) {
      busy.t -= h;
      if (busy.t <= 0) (busy.st = 'ready'), subSay('TUBE ' + (STUBE.T.indexOf(busy) + 1) + ' RELOADED (' + TORPS[busy.ty].name + ')', rk === 'f' ? 'FORWARD ROOM' : 'AFTER ROOM');
    } else if (STUBE.rack[rk].length && !STUBE.queue.length) {
      const e = room.find((t) => t.st === 'empty');
      if (e) (e.st = 'loading'), (e.ty = STUBE.rack[rk].shift()), (e.t = T_LOAD);
    }
  }
}
