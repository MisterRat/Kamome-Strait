/* THE OBJECTIVE MARKER: WHERE TO GO NEXT (the user's, 2026-12-12: "all missions and training where I need to go somewhere, make it clear
   where"; first the M4A3's, made shared for every simulator 2026-12-12). Every mission and drill that sends the player somewhere says
   where next: a green marker over the place, its name and how far, the same at every station and from the chase view; off the screen
   (or behind) it sits at the edge, an arrow pointing the way to turn. Where the task is to hold or fight where she stands, no marker.
   The place comes from the role: SIMS.cur.goal() -> [x, z, NAME, y] (y: the height the marker stands at; left out, 4 m over the
   ground or the sea) or null. The frame loop draws it each frame (objHud). The simulator's display options carry its switch
   ({ id: 'obj', g: 'Aids' }: Display options > Aids > Objective marker). OBJ.S: its settings, in one place. */
const OBJ = { S: { col: 'rgba(90,230,120,0.95)', arrive: 15 /* within this (m) the marker goes */ }, cv: null };
function objHud() {
  const R_ = SIMS.cur;
  if (!R_ || !R_.goal) return;
  if (!OBJ.cv) {
    const c = document.createElement('canvas');
    c.id = 'objMk';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:5';
    document.body.appendChild(c);
    OBJ.cv = c;
  }
  const c = OBJ.cv,
    w = started && !paused && !crashed && !PHOTO.on && !ROAM.on && UI.vis('obj') ? R_.goal() : null,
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
    y0 = w[3] != null ? w[3] : Math.max(typeof OCEAN !== 'undefined' ? OCEAN.Y : 0, WORLD.hm(w[0], w[1])) + 4,
    s = new THREE.Vector3(w[0], y0, w[1]).project(cam),
    behind = s.z > 1;
  let x = behind ? -s.x : s.x,
    y = behind ? -s.y : s.y;
  const mx = 0.9,
    my = 0.8,
    off = behind || Math.abs(x) > mx || Math.abs(y) > my;
  if (off) {
    const m = Math.max(Math.abs(x) / mx, Math.abs(y) / my, 1e-3);
    (x /= m), (y /= m);
    if (behind && Math.abs(y) < my * 0.98) y = -my * 0.2 /* behind: at the side to turn to, a little below the middle */;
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
