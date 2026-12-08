/* =====================================================================================================================
   QUALIFICATION CARDS (PLAN_Roncador_SS-301 9): as a submarine sailor qualified station by station, so does her crew here: each
   station with drills has a card, and a drill passed (SATISFACTORY, 60 or better) is signed off on it; a station is QUALIFIED when
   every drill on its card is passed. The cards are kept between visits (this browser). They show in the drill list's heading at the
   station (T), on the Training tab (each drill: PASSED and its best grade, in Hardcore marked HC) and in the patrol report. Every
   live mission stays open in free play: the cards are the crew's record, not a gate.
   AND TWO GUNNERY DRILLS for station 8's card:
     Battle surface (8): a target (an old picket boat) at 2,500 yards; man the 5"/25, sink her, then on "cease fire" clear the deck and
       dive: below 60 feet. Graded on the time to sink her and the time to get down.
     Anti-aircraft gunnery (8, again for the 40 mm or the 20 mm): a target plane (flying a Betty's track for the exercise) makes a run
       across her at 150 knots, 400 m up, about 1,200 m off; hit it. Graded on the hits; shot down is full marks.
   ===================================================================================================================== */
const SQUAL = (() => {
  let q = {};
  try {
    q = JSON.parse(localStorage.getItem('ss301.qual') || '{}') || {};
  } catch (e) {}
  return q;
})();
function squalRecord(id, score, hc) {
  const r = SQUAL[id] || { best: 0, hc: false };
  r.best = Math.max(r.best, score);
  if (score >= 60 && hc) r.hc = true;
  SQUAL[id] = r;
  try {
    localStorage.setItem('ss301.qual', JSON.stringify(SQUAL));
  } catch (e) {}
  if (score >= 60) note('SIGNED OFF ON THE QUALIFICATION CARD');
}
const squalPassed = (id) => !!(SQUAL[id] && SQUAL[id].best >= 60);
const squalTag = (id) => (squalPassed(id) ? '  ✓ PASSED ' + SQUAL[id].best + (SQUAL[id].hc ? ' HC' : '') : '');
/* a station's card: QUALIFIED, or how many of its drills are passed */
function squalStn(stn) {
  const L = DRILLS.filter((d) => d.sim === 'ss301' && d.stn === stn),
    n = L.filter((d) => squalPassed(d.id)).length;
  return n === L.length ? 'QUALIFIED' : n + ' of ' + L.length + ' passed';
}
/* the crew's record for the patrol report */
function squalSummary() {
  const S = [...new Set(DRILLS.filter((d) => d.sim === 'ss301').map((d) => d.stn))].sort((a, b) => a - b);
  return S.map((s) => 'station ' + s + ' ' + squalStn(s).toLowerCase()).join(' · ');
}
DRILLS.push(
  {
    sim: 'ss301',
    id: 'ssBattle',
    stn: 8,
    title: 'Battle surface',
    what: 'Surfaced, a target (an old picket boat) at 2,500 yards. Man the 5"/25 (station 8), sink her, then on "cease fire" clear the deck and dive (Z): below 60 feet.',
    start(D) {
      subDrillPlace();
      Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 2, u: 4 * SUBP.KN, crs: 0, vents: false, bowOut: false });
      subGunReset();
      const b = Math.random() * Math.PI * 2,
        r = 2500 * 0.9144;
      D.s = SHIPPING.make('jp-tug', { x: pos.x + Math.sin(b) * r, z: pos.z - Math.cos(b) * r, yw: Math.random() * 6.28, v: 4 * SUBP.KN, kind: 'cargo', name: 'TARGET' });
      D.s.len = 30;
      subSay('TARGET IN SIGHT, 2,500 YARDS. BATTLE SURFACE! GUN CREW TO THE DECK GUN', 'INSTRUCTOR');
    },
    step(D) {
      if (D.sunk === undefined && D.s.t && D.s.t.dead) (D.sunk = D.t), subSay('CEASE FIRE! CLEAR THE DECK! DIVE! DIVE!', 'INSTRUCTOR');
      if (D.sunk !== undefined && D.down === undefined && subKeel() >= 60) D.down = D.t - D.sunk;
      if (D.down !== undefined || D.t > 480) {
        const hc = D.hc;
        drillEnd(D, (D.sunk !== undefined ? drillMark(D.sunk, hc ? 120 : 150, hc ? 360 : 420, 50) : 0) + (D.down !== undefined ? drillMark(D.down, hc ? 50 : 60, hc ? 110 : 140, 50) : 0), [
          D.sunk !== undefined ? 'Sunk in ' + Math.round(D.sunk) + ' s with ' + SGUN.fired + ' rounds, ' + SGUN.hits + ' hits' : 'She was still afloat',
          D.down !== undefined ? 'From "cease fire" to 60 feet: ' + Math.round(D.down) + ' s' : 'She did not get down',
        ]);
      }
    },
    stop: () => SHIPPING.clear(),
    box: (D) => (D.sunk === undefined ? SGUN.fired + ' rounds, ' + SGUN.hits + ' hits · ' + Math.round(480 - D.t) + ' s left' : 'Depth ' + Math.round(subKeel()) + ' ft · Z dives'),
  },
  {
    sim: 'ss301',
    id: 'ssAA',
    stn: 8,
    title: 'Anti-aircraft gunnery',
    what: 'Surfaced: a target plane (flying a Betty\'s track for the exercise) makes a run across her at 150 knots, 400 m up. At the 40 mm or the 20 mm (8 again), put the plane on the ring for its speed and walk the tracer on. Hits count; shot down is full marks.',
    start(D) {
      subDrillPlace();
      Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 2, u: 4 * SUBP.KN, crs: 0, vents: false, bowOut: false });
      saaReset();
      SAA.man = 1;
      const b = Math.random() * Math.PI * 2,
        ax = Math.sin(b),
        az = -Math.cos(b) /* the run's line, 1,200 m off her, 7 km out at the start */;
      D.a = airMake(pos.x, pos.z, 4000, pos.x - az * 1200 - ax * 7000, pos.z + ax * 1200 - az * 7000);
      Object.assign(D.a, { mode: 'pass', practice: true, alt: 400, vp: 77, yw: Math.atan2(-az, ax) });
      D.a.p.y = OCEAN.Y + 400;
      D.h0 = SAA.hits;
      subSay('TARGET PLANE INBOUND FOR ITS RUN. AA CREWS, COMMENCE FIRING WHEN IN RANGE', 'INSTRUCTOR');
    },
    step(D) {
      const a = D.a,
        r = a.p.distanceTo(pos);
      D.near = Math.min(D.near || 1e9, r);
      if (a.mode === 'down' || (D.near < 3000 && r > 7000) || D.t > 300) {
        const n = SAA.hits - D.h0;
        drillEnd(D, a.mode === 'down' ? 100 : Math.min(90, n * 20), [n + ' hits on the target plane' + (a.mode === 'down' ? ': shot down' : ''), 'Closest it came: ' + Math.round(D.near / 0.9144) + ' yd']);
      }
    },
    stop: () => airReset(),
    box: (D) => SAA.hits - D.h0 + ' hits · the plane at ' + Math.round(D.a.p.distanceTo(pos) / 0.9144) + ' yd',
  },
);
