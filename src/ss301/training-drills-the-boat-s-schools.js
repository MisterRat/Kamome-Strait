/* =====================================================================================================================
   RONCADOR'S TRAINING DRILLS (R6, PLAN_Roncador_SS-301 9), on the shared drill framework (DRILLS): picked from the pause menu's
   Training tab, each in the exercise area (the sanctuary: no enemy comes), at its station. Normal: forgiving; Hardcore: the real
   windows (the quick dive's 60 seconds, the periscope depth held within a foot or two).
     Quick dive (5): from the surface at full speed to periscope depth, timed from the alarm; the overshoot counts against you.
     Hold periscope depth (5): you have the planes, at one-third, with the trim a little out; three minutes; the depth's error.
     Sound bearings (4): three ships round her; find and mark each by sound (Space) within three minutes; the bearings' error.
     TDC check problem (3): the daily check problem (Current Doctrine 2502-2507): the instructor feeds bearings and ranges on a
       target; the TDC starts with a wrong setting and is yours ([ ] ; ' , .); make the solution check and match her real track.
   ===================================================================================================================== */
const subDrillPlace = () => {
  const [x, z] = subOpenSea();
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = 0;
  q.setFromAxisAngle(SUB.YAX, 0);
  SUBB.moored = false;
};
const subPerDepth = () => Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 4, u: 2 * SUBP.KN, crs: 0, trim: 0, pitch: 0, vd: 0 });
DRILLS.push(
  {
    sim: 'ss301',
    id: 'ssPlane',
    stn: 1,
    title: 'Lookout and dive',
    what: 'On the bridge, surfaced, by day: a Betty is coming in. When the lookout calls it, dive (Z) and get her below 100 feet before it can drop. Doctrine: dive for every aircraft.',
    start(D) {
      subDrillPlace();
      Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 6, u: 14 * SUBP.KN, crs: 0, vents: false, bowOut: false });
      const b = Math.random() * Math.PI * 2;
      D.a = airMake(pos.x, pos.z, 4000, pos.x + Math.sin(b) * 16000, pos.z - Math.cos(b) * 16000);
      D.a.mode = 'attack';
      D.a.dat = { x: pos.x, z: pos.z };
      D.a.yw = Math.atan2(-(pos.z - D.a.p.z), pos.x - D.a.p.x);
      D.seen = null;
      D.dmg0 = SUBP.dmg;
    },
    step(D) {
      if (D.seen === null && D.a.look) D.seen = D.t;
      const k = subKeel();
      if (D.seen !== null && !D.deep && k >= 100) D.deep = D.t - D.seen;
      if ((D.a.mode === 'circle' || D.a.mode === 'down') && D.dropT === undefined) D.dropT = D.t;
      if ((D.dropT !== undefined && D.t - D.dropT > 15) || D.t > 240) {
        const hurt = SUBP.dmg - D.dmg0;
        drillEnd(D, (D.deep ? drillMark(D.deep, D.hc ? 60 : 75, D.hc ? 110 : 140, 70) : 0) + (hurt < 0.01 ? 30 : 0), [D.deep ? 'From the lookout\'s call to 100 feet: ' + D.deep.toFixed(0) + ' s' : 'She was not below 100 feet when it dropped', hurt < 0.01 ? 'The plane did her no harm' : 'The plane hurt her (bombs and guns): hull damage ' + Math.round(hurt * 100) + '%']);
      }
    },
    stop: () => airReset(),
    box: (D) => (D.seen === null ? 'Lookouts posted. Watch the sky...' : 'Depth ' + Math.round(subKeel()) + ' ft \u00b7 ' + (D.t - D.seen).toFixed(0) + ' s since the call \u00b7 Z dives'),
  },
  {
    sim: 'ss301',
    id: 'ssQdive',
    stn: 5,
    title: 'Quick dive',
    what: 'From the surface at full speed to periscope depth (60 ft). The alarm rings after three seconds. Under a minute is the standard; do not overshoot.',
    start(D) {
      subDrillPlace();
      Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 7, u: 17 * SUBP.KN, crs: 0, vents: false, bowOut: false, manual: false });
      D.alarm = 3;
      D.t0 = null;
      D.max = 0;
      drillSay('INSTRUCTOR', 'STAND BY. THE ALARM WILL RING.');
    },
    step(D, dt) {
      if (D.alarm > 0 && (D.alarm -= dt) <= 0) (D.t0 = D.t), subDive(60);
      if (D.t0 === null) return;
      const k = subKeel();
      D.max = Math.max(D.max, k);
      if (!D.reach && k >= 55) D.reach = D.t - D.t0;
      if (D.reach && D.t - D.t0 > D.reach + 40) {
        const over = Math.max(0, D.max - 60),
          s = drillMark(D.reach, D.hc ? 50 : 60, D.hc ? 90 : 120, 70) + drillMark(over, 3, 25, 30);
        drillEnd(D, s, ['Alarm to 55 feet: ' + D.reach.toFixed(0) + ' s (standard: under 60)', 'Deepest: ' + Math.round(D.max) + ' ft (overshoot ' + Math.round(over) + ' ft)']);
      }
      if (D.t - D.t0 > 240) drillEnd(D, 0, ['She did not reach periscope depth in four minutes']);
    },
    box: (D) => (D.t0 === null ? 'Stand by for the alarm...' : 'Depth ' + Math.round(subKeel()) + ' ft · ' + (D.t - D.t0).toFixed(0) + ' s since the alarm' + (D.hc ? ' · Hardcore: open the vents (V)' : '')),
  },
  {
    sim: 'ss301',
    id: 'ssHold',
    stn: 5,
    title: 'Hold periscope depth',
    what: 'You have the planes (R rise, F dive) at one-third speed with the trim a little out. Hold 60 feet for three minutes.',
    start(D) {
      subDrillPlace();
      subPerDepth();
      SUBP.trim = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 1.5);
      SUBP.manual = true;
      D.err = 0;
      D.n = 0;
      D.worst = 0;
      drillSay('INSTRUCTOR', 'YOU HAVE THE PLANES. HOLD SIXTY FEET.');
    },
    step(D, dt) {
      const e = subKeel() - 60;
      D.err += e * e * dt;
      D.n += dt;
      D.worst = Math.max(D.worst, Math.abs(e));
      if (D.t > 180) {
        const rms = Math.sqrt(D.err / D.n);
        SUBP.manual = false;
        drillEnd(D, drillMark(rms, D.hc ? 1 : 2, D.hc ? 6 : 10, 80) + drillMark(D.worst, 4, 20, 20), ['Average error ' + rms.toFixed(1) + ' ft, the worst ' + D.worst.toFixed(1) + ' ft', D.worst > 13 ? 'She broached or went deep enough to lose the scope' : 'The scope kept its height']);
      }
    },
    stop: () => (SUBP.manual = false),
    box: (D) => 'Depth ' + subKeel().toFixed(1) + ' ft · ' + Math.max(0, 180 - D.t).toFixed(0) + ' s to go · R rise, F dive',
  },
  {
    sim: 'ss301',
    id: 'ssSound',
    stn: 4,
    title: 'Sound bearings',
    what: 'Three ships are under way round her. Train the listening (Q / E) and mark each one by sound (Space) within three minutes.',
    start(D) {
      subDrillPlace();
      subPerDepth();
      SUBP.bell = 3;
      D.ships = [];
      for (let i = 0; i < 3; i++) {
        const b = Math.random() * Math.PI * 2,
          r = 3000 + Math.random() * 3000;
        D.ships.push(SHIPPING.make(i === 2 ? 'jp-ukuru' : 'jp-type2a', { x: pos.x + Math.sin(b) * r, z: pos.z - Math.cos(b) * r, yw: Math.random() * 6.28, v: (i === 2 ? 12 : 8) * SUBP.KN, kind: i === 2 ? 'escort' : 'cargo' }));
      }
      D.found = new Set();
      SNR.marks.length = 0;
      D.err = [];
    },
    step(D) {
      for (const [s, e] of SNR.marks.splice(0)) if (D.ships.includes(s) && !D.found.has(s)) D.found.add(s), D.err.push(e);
      if (D.found.size === 3 || D.t > 180) {
        const mean = D.err.length ? D.err.reduce((a, b) => a + b, 0) / D.err.length : 30;
        drillEnd(D, D.found.size * 25 + drillMark(mean, 2, 15, 25) * (D.found.size / 3), [D.found.size + ' of 3 ships found by sound', 'Trained bearing off by ' + mean.toFixed(1) + ' degrees on average']);
      }
    },
    stop: () => SHIPPING.clear(),
    box: (D) => D.found.size + ' of 3 marked · ' + Math.max(0, 180 - D.t).toFixed(0) + ' s · Q / E train, Space marks',
  },
  {
    sim: 'ss301',
    id: 'ssTdc',
    stn: 3,
    title: 'TDC check problem',
    what: 'The instructor feeds bearings and ranges on a target every 40 seconds. The TDC (the Torpedo Data Computer, which works out where to aim) starts with a wrong setting and it is yours: make the solution check (its track agrees with the bearings and ranges) ([ ] speed, ; \' course, , . range) within four minutes.',
    start(D) {
      subDrillPlace();
      subPerDepth();
      SUBP.bell = 3;
      const b = Math.random() * Math.PI * 2,
        r = 4500;
      D.s = SHIPPING.make('jp-type2a', { x: pos.x + Math.sin(b) * r, z: pos.z - Math.cos(b) * r, yw: Math.random() * 6.28, v: (7 + Math.random() * 4) * SUBP.KN, kind: 'cargo' });
      TDC.tgt = D.s;
      TDC.obs = [];
      TDC.len = D.s.len;
      const dx = D.s.m.position.x - pos.x,
        dz = D.s.m.position.z - pos.z,
        cw = D.s.yw + (Math.random() < 0.5 ? -1 : 1) * 0.6,
        vw = D.s.v * 1.5;
      TDC.est = { x: pos.x + dx * 1.15, z: pos.z + dz * 1.15, vx: Math.cos(cw) * vw, vz: -Math.sin(cw) * vw };
      TDC.auto = false;
      D.next = 5;
    },
    step(D, dt) {
      if ((D.next -= dt) <= 0) {
        D.next = 40;
        const dx = D.s.m.position.x - pos.x,
          dz = D.s.m.position.z - pos.z;
        tdcObserve(brgOf(dx, dz) + gss() * 0.3, Math.hypot(dx, dz) * (1 + gss() * 0.02));
        TDC.auto = false;
      }
      if (D.t > 240) {
        const tr = tdcTrack(),
          ce = Math.abs(angN(tr.crs - brgOf(Math.cos(D.s.yw), -Math.sin(D.s.yw)))),
          se = Math.abs(tr.kn - D.s.v / SUBP.KN);
        drillEnd(D, drillMark(ce, 3, 25, 50) + drillMark(se, 0.5, 4, 30) + (TDC.ok ? 20 : 0), ['Course off by ' + ce.toFixed(0) + ' degrees, speed by ' + se.toFixed(1) + ' knots', TDC.ok ? 'The solution checked at the last observation' : 'The solution did not check']);
      }
    },
    stop: () => ((TDC.auto = true), SHIPPING.clear()),
    box: (D) => 'Next observation in ' + Math.max(0, D.next).toFixed(0) + ' s · ' + Math.max(0, 240 - D.t).toFixed(0) + ' s left',
  },
);
SIMS.add({
  id: 'ss301',
  training: () => DRILLS.filter((d) => d.sim === 'ss301').map((d) => ['drill:' + d.id, d.title + squalTag(d.id), d.what, d.stn]),
  drillWho: () => 'INSTRUCTOR',
  drillHC: () => FM.on,
  drillSay: (who, txt) => note(who + ': ' + txt),
  drillTitle: (stn) => ({ 1: 'THE BRIDGE', 3: 'TDC', 4: 'SOUND', 5: 'DIVING STATION', 8: 'THE GUNS' }[stn] || 'TRAINING') + ' · ' + squalStn(stn),
  drillGraded: (id, score, hc) => squalRecord(id, score, hc),
});
