/* THE OBJECTIVE MARKER (the user's, 2026-12-12: "all missions and training where I need to go somewhere, make it clear where"). Every
   mission and every drill that sends her somewhere says where next: a green marker over the place, its name and how far, the same at
   every station and from the chase view; off the screen (or behind her) it sits at the edge, an arrow pointing the way to turn. Where
   the task is to hold or fight where she stands, no marker. The mission's goals show at every station too (the commander's box, the
   missions piece: the other stations' copies at the end here).
   Each mission's (TSPEC.where(M), the missions 2 and 3 here) and each drill's (d.where(D)) next place: [x, z, NAME] or null.
   Display options > Aids > Objective marker turns it off. OBJ.S: its settings, in one place. */
const OBJ = { S: { col: 'rgba(90,230,120,0.95)', arrive: 15 /* within this (m) the marker goes */ }, cv: null };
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
/* each frame, over the view */
function objHud() {
  if (!OBJ.cv) {
    const c = document.createElement('canvas');
    c.id = 'tkObj';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:5';
    document.body.appendChild(c);
    OBJ.cv = c;
  }
  const c = OBJ.cv,
    w = started && !paused && !crashed && !PHOTO.on && !ROAM.on && UI.vis('obj') ? objWhere() : null,
    dist = w ? Math.hypot(w[0] - pos.x, w[1] - pos.z) : 0;
  if (!w || dist < OBJ.S.arrive) {
    if (c.dataset.on) c.getContext('2d').clearRect(0, 0, c.width, c.height), delete c.dataset.on;
    return;
  }
  c.dataset.on = 1;
  if (c.width !== innerWidth || c.height !== innerHeight) (c.width = innerWidth), (c.height = innerHeight);
  const g = c.getContext('2d'),
    W = c.width,
    H = c.height,
    s = new THREE.Vector3(w[0], WORLD.hm(w[0], w[1]) + 4, w[1]).project(cam),
    behind = s.z > 1;
  let x = behind ? -s.x : s.x,
    y = behind ? -s.y : s.y;
  const mx = 0.9,
    my = 0.8,
    off = behind || Math.abs(x) > mx || Math.abs(y) > my;
  if (off) {
    const m = Math.max(Math.abs(x) / mx, Math.abs(y) / my, 1e-3);
    (x /= m), (y /= m);
    if (behind && Math.abs(y) < my * 0.98) y = -my * 0.2 /* behind her: at the side she must turn to, a little below the middle */;
  }
  const px = ((x + 1) / 2) * W,
    py = ((1 - y) / 2) * H,
    r = Math.min(W, H) * 0.022;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = g.fillStyle = OBJ.S.col;
  g.lineWidth = 3;
  g.save();
  g.translate(px, py);
  if (off) {
    /* an arrow pointing the way */
    g.rotate(Math.atan2(-y, x));
    g.beginPath();
    g.moveTo(r * 1.3, 0);
    g.lineTo(-r * 0.7, -r * 0.8);
    g.lineTo(-r * 0.3, 0);
    g.lineTo(-r * 0.7, r * 0.8);
    g.closePath();
    g.fill();
  } else {
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r, 0);
    g.lineTo(0, r);
    g.lineTo(-r, 0);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(0, r);
    g.lineTo(0, r * 2.2);
    g.stroke();
  }
  g.restore();
  const t = w[2] + ' · ' + (dist < 1000 ? Math.round(dist / 10) * 10 + ' m' : (dist / 1000).toFixed(1) + ' km');
  g.font = 'bold ' + Math.round(H * 0.02) + 'px monospace';
  g.textAlign = px < W * 0.25 ? 'left' : px > W * 0.75 ? 'right' : 'center';
  g.textBaseline = 'top';
  const tx = px + (g.textAlign === 'left' ? -r : g.textAlign === 'right' ? r : 0),
    ty = py + r * (off ? 1.4 : 2.5);
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(0,0,0,0.75)';
  g.strokeText(t, tx, ty);
  g.fillText(t, tx, ty);
}
/* the mission's goals at the other stations too (the commander's box is the missions piece's): after each station's own boxes */
{
  const M0 = DRILLP.find((p) => p.stn === 1 && p.inDrill && p.html && /TSPEC/.test(String(p.html)));
  if (M0) for (const st of [2, 3, 4, 5]) DRILLP.push({ stn: st, show: () => TMIS.on && TMIS.on !== 'free' && !TMIS.done && STATION.stn === st, html: M0.html, inDrill: true });
}
