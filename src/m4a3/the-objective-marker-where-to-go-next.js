/* THE OBJECTIVE MARKER (the user's, 2026-12-12: "all missions and training where I need to go somewhere, make it clear where"). Every
   mission and every drill that sends her somewhere says where next: a green marker over the place, its name and how far, the same at
   every station and from the chase view; off the screen (or behind her) it sits at the edge, an arrow pointing the way to turn. Where
   the task is to hold or fight where she stands, no marker. The mission's goals show at every station too (the commander's box, the
   missions piece: the other stations' copies at the end here).
   Each mission's (TSPEC.where(M), the missions 2 and 3 here) and each drill's (d.where(D)) next place: [x, z, NAME] or null, handed
   to the shared marker through the role's goal() (the marker itself is shared/the-objective-marker-where-to-go-next.js since
   M4A3 0.72). Display options > Aids > Objective marker turns it off. */
/* the missions' next places */
/* the landing: the gap in the mines, then the camp's gate (where the coral road comes up onto the camp's gravel: its edge elsewhere is a
   step she cannot climb), then into the camp */
TSPEC.m1.where = (M) => {
  const CB = FS.army.find((a) => a.id === 'camp'),
    gate = CB ? CB.w(0, 150) : null;
  if (!M.past && M.gap && near2([pos.x, pos.z], M.gap, 25)) M.past = true;
  if (!M.past && M.gap) return [M.gap[0], M.gap[1], 'THE GAP IN THE MINES: KEEP BETWEEN THE TAPES'];
  if (gate && !M.atGate && near2([pos.x, pos.z], gate, 20)) M.atGate = true;
  return gate && !M.atGate ? [gate[0], gate[1], 'CAMP BUCKNER: THE GATE'] : [LAND.P.camp[0], LAND.P.camp[1], 'CAMP BUCKNER'];
};
TSPEC.m4.where = (M) => {
  const i = M.posts.findIndex((c) => !c.t.dead);
  return i >= 0 ? [M.posts[i].t.c.x, M.posts[i].t.c.z, 'TOMB ' + (i + 1) + ': HE THROUGH ITS DOOR'] : [8950, 27350, 'THE SLOPE: THE SQUADS ONTO IT'];
};
TSPEC.m5.where = (M) => (LAND.bridged ? [LAND.P.ditch[0] - 60, LAND.P.ditch[1], 'ACROSS THE DITCH'] : [M.edge[0] + 30, M.edge[1], 'THE DITCH: COVER THE ENGINEERS']);
TSPEC.m6.where = (M) => {
  const i = M.caves.findIndex((c) => !c.t.dead);
  return i >= 0 ? [M.caves[i].port.x, M.caves[i].port.z, 'CAVE ' + (i + 1) + ': KEEP ITS PORT QUIET'] : null;
};
TSPEC.m7.where = () => [LAND.P.kagi[0], LAND.P.kagi[1], 'THE RIDGE: HOLD HERE'];
TSPEC.m8.where = (M) => [M.st[0], M.st[1], 'THE STALLED TANK: HOLD IT'];
TSPEC.m9.where = (M) => {
  const i = M.caves.findIndex((c) => !c.t.dead);
  return i >= 0 ? [M.caves[i].port.x, M.caves[i].port.z, 'CAVE ' + (i + 1)] : [LAND.P.hill56[0], LAND.P.hill56[1], 'HILL 56: THE SQUADS ON TOP'];
};
TSPEC.m10.where = (M) => [M.south[0], M.south[1], 'THE BRIDGE'];
TSPEC.m11.where = (M) => [M.d[0], M.d[1], 'DEPOT MIKAWA'];
TSPEC.m12.where = (M) => (M.bat.some((g) => !g.t.dead) && near2([pos.x, pos.z], M.p, 1500) ? null : [M.p[0], M.p[1], 'PORT UGAKI: THE IJN BASE']);
/* the drills' next places */
{
  const D_ = (id) => DRILLS.find((d) => d.id === id && d.sim === 'm4a3') || {};
  const crs = (D) => {
    const S = DRV_DRILL.stn(),
      n = S[D.next];
    return n ? [BA.CO.x + (n[1] + n[2]) / 2, BA.CO.z, 'STATION ' + n[0]] : [BA.CO.x + 210, BA.CO.z, 'THE FINISH'];
  };
  D_('course').where = crs;
  D_('buttoned').where = crs;
  D_('hulldown').where = () => [BA.CO.x + BA.CO.berm.u, BA.CO.z + BA.CO.berm.d, 'THE BERM: STOP WITH ONLY THE TURRET OVER ITS CREST'];
  D_('orders').where = (D) => (D.B ? [D.B.c.x, D.B.c.z, 'THE BOARD: HALT BESIDE IT'] : null);
  D_('squad').where = (D) => (D.s && infAlive(D.s).length ? [D.s.x, D.s.z, 'THE SQUAD: STAY WITH THEM'] : null);
}
/* where next now: the drill's if one is running, else the mission's */
function objWhere() {
  if (DRILL.on) return DRILL.on.where && DRILL.D ? DRILL.on.where(DRILL.D) : null;
  if (!TMIS.on || TMIS.on === 'free' || TMIS.done) return null;
  if (TSPEC[TMIS.on]) return TSPEC[TMIS.on].where && TMIS.M ? TSPEC[TMIS.on].where(TMIS.M) : null;
  if (TMIS.on === 'm2') return [UEZ.village[0], UEZ.village[1], 'UEZATO: STAY WITH THE SQUADS'];
  if (TMIS.on === 'm3') return [TAB.village[0], TAB.village[1], TMIS.ca ? 'TABARU: HOLD IT' : 'TABARU: STAY WITH THE SQUADS'];
  return null;
}
/* the shared marker (shared/the-objective-marker-where-to-go-next.js) asks the role; the marker 4 m over the ground, as it always was */
SIMS.add({
  id: 'm4a3',
  goal: () => {
    const w = objWhere();
    return w ? [w[0], w[1], w[2], WORLD.hm(w[0], w[1]) + 4] : null;
  },
});
/* the mission's goals at the other stations too (the commander's box is the missions piece's): after each station's own boxes */
{
  const M0 = DRILLP.find((p) => p.stn === 1 && p.inDrill && p.html && /TSPEC/.test(String(p.html)));
  if (M0) for (const st of [2, 3, 4, 5]) DRILLP.push({ stn: st, show: () => TMIS.on && TMIS.on !== 'free' && !TMIS.done && STATION.stn === st, html: M0.html, inDrill: true });
}
