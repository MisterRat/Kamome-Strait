/* =====================================================================================================================
   RECONNAISSANCE (PLAN_Roncador_SS-301 10.2, Current Doctrine III.7): periscope photographs of Port Ugaki for the planners. Four
   objectives: the harbour entrance and its boom, the naval yard and what lies at its piers, the west headland and the east headland
   (their gun positions). At the periscope (2) in this mission Space takes a photograph instead of a mark: the objective must be in the
   field of view (high power's 8 degrees, low power's 32), within 6,000 yards, and she steady (3 knots or less) with the scope fully up.
   High power and a closer view make the better picture. The enemy's minefield lies inside 2,500 yards of the entrance and a patrol boat
   works the approach: photograph from outside the field, with short looks. Then retire to seaward (15 km) for the sketch report.
   Graded on the objectives photographed and their quality (range, power), the periscope's exposure and whether she was detected.
   ===================================================================================================================== */
const SREC = { on: false, T: [], shots: 0, seen: false, exp0: 0 };
SUB_MIS.push(['recon', 'Reconnaissance: photographs of Port Ugaki', 'By day, submerged. The planners want periscope photographs of Port Ugaki: the entrance and its boom, the naval yard, the west and east headlands. At the periscope Space photographs what is in the field (within 6,000 yards, steady, scope up; high power is better). Keep outside the minefield (inside 2,500 yards of the entrance) and away from the patrol boat; then retire to seaward.', 2]);
function srecReset() {
  Object.assign(SREC, { on: false, T: [], shots: 0, seen: false, exp0: 0 });
}
function srecMission() {
  const U = smineUgaki();
  smineField();
  SREC.on = true;
  SREC.T = [
    ['the harbour entrance and its boom', U.w(0, 0)],
    ['the naval yard and its piers', U.w(0, -120)],
    ['the west headland', U.w(-1400, 60)],
    ['the east headland', U.w(1400, 60)],
  ].map(([name, p]) => ({ name, p, q: 0, r: null }));
  const [x, z] = U.w(1200, 9000);
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = -Math.atan2(-U.S.x, U.S.z);
  q.setFromAxisAngle(SUB.YAX, SUB.hdg);
  Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 3, u: 3 * SUBP.KN, crs: subHdgDeg(), trim: 0 });
  smPatrol(3000);
  SREC.exp0 = SCOPE.total;
  subSay('PORT UGAKI BEARING ' + pad3(brgOf(U.O.x - x, U.O.z - z)) + ', ' + Math.round(Math.hypot(U.O.x - x, U.O.z - z) / 0.9144 / 100) * 100 + ' YARDS. FOUR OBJECTIVES TO PHOTOGRAPH: THE ENTRANCE, THE YARD, THE WEST AND EAST HEADLANDS. MINEFIELD INSIDE 2,500 YARDS OF THE ENTRANCE', 'CAPTAIN');
}
/* a photograph at the periscope */
function srecPhoto() {
  if (!scopeDry()) return note('THE PERISCOPE IS NOT UP: ITS HEAD MUST BE OUT OF THE WATER');
  const kn = Math.abs(SUBP.u) / SUBP.KN;
  if (kn > 3.2) return note('TOO FAST: THE PICTURE WILL SHAKE (3 KNOTS OR LESS)');
  const half = SCOPE.hi ? 4 : 16,
    b = scopeBrg();
  let best = null;
  for (const t of SREC.T) {
    const r = Math.hypot(t.p[0] - pos.x, t.p[1] - pos.z),
      off = Math.abs(angN(brgOf(t.p[0] - pos.x, t.p[1] - pos.z) - b));
    if (off < half && r < 6000 * 0.9144 && (!best || off < best.off)) best = { t, r, off };
  }
  SREC.shots++;
  if (typeof SND !== 'undefined' && SND.tone) SND.tone(1800, 1200, 0.05, 0.06, 'square');
  if (!best) return note('PHOTOGRAPH TAKEN: NOTHING OF USE IN THE FIELD (OR BEYOND 6,000 YARDS)');
  /* its quality: high power, and the closer the better (2,500 yd is as close as she can come outside the field) */
  const yd = best.r / 0.9144,
    q = (SCOPE.hi ? 1 : 0.6) * Math.max(0.3, Math.min(1, (6000 - yd) / 3000 + 0.3));
  if (q > best.t.q) (best.t.q = q), (best.t.r = yd);
  note('PHOTOGRAPH: ' + best.t.name.toUpperCase() + ' AT ' + Math.round(yd / 100) * 100 + ' YD, ' + (SCOPE.hi ? 'HIGH' : 'LOW') + ' POWER (' + SREC.T.filter((t) => t.q).length + ' OF 4)');
}
function srecTick() {
  if (SUBM.id !== 'recon' || SUBM.done) return;
  smPatrolStep();
  if (!SREC.seen && SHIPPING.L.some((s) => s.esc && s.esc.mode !== 'screen')) SREC.seen = true;
  const U = smineUgaki();
  if (SREC.T.some((t) => t.q) && Math.hypot(pos.x - U.O.x, pos.z - U.O.z) > 15000) {
    SUBM.done = true;
    const got = SREC.T.filter((t) => t.q),
      exp = SCOPE.total - SREC.exp0;
    subDebrief('Reconnaissance of Port Ugaki', (got.reduce((a, t) => a + t.q, 0) / 4) * 70 + drillMark(exp, 120, 600, 15) + (SREC.seen ? 0 : 15), [
      ...SREC.T.map((t) => (t.q ? '✓ ' : '✗ ') + t.name + (t.q ? ': ' + Math.round(t.r / 100) * 100 + ' yd, ' + (t.q > 0.75 ? 'a good picture' : t.q > 0.45 ? 'a fair picture' : 'a poor picture') : ': not photographed')),
      'The periscope was up ' + Math.round(exp) + ' s in all',
      SREC.seen ? 'She was detected: the harbour knows a submarine has been looking' : 'She was not detected',
      'Sketch report: the entrance, the yard, the headlands and the minefield\'s edge, from ' + SREC.shots + ' photographs',
    ]);
  }
}
