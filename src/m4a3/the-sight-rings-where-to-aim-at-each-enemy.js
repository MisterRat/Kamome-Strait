/* THE SIGHT RINGS (the user's, 2026-12-12: "a targeting reticle like the other games that takes into account drop and speed", with a
   switch like theirs): the PCE-842's rings, on the tank. At the in-game gun the player is on, an orange ring with a small cross on every
   enemy in its reach: put the sight's cross (or the view's centre) in the ring and the round meets him. Each ring is flown, not guessed:
   the round's own flight (BAL, the one drag law: its drag and its drop), the time it takes, his motion over that time (measured frame
   to frame and smoothed) and the tank's own (the 75's rounds leave with her speed, as g75Fire fires them). Beyond the in-game gun's
   effective range no ring to aim by: a grey ring on the enemy himself. An enemy behind a rise of the ground gets none (no ring gives
   away what the crew cannot see). Close rings (a squad, a gun and its crew) are drawn once.
     the 75 mm     at the gunner's sights, for the round loaded (or loading, or called): AP, HE and smoke fly very differently
     the .50       the loader head out
     the bow .30   the bow gunner head out, inside the ball mount's arc
   The switches: Display options > Sight rings (the 75 mm gun, the machine guns), both on by default. Hardcore 'rings' takes them away
   (Hardcore is always realistic: the crews had no such aid). RING.S: the settings, in one place. */
const RING = {
  S: {
    /* the effective ranges (m): the 75's reticle runs to 4,200 yd for AP, its HE marks to 2,000 yd; smoke about 1,500 m; the .50 about
       1,800 m; the .30 about 1,000 yd. Rings are shown for enemies out to RANGE_SHOW times that (the farther ones grey) */
    eff: { AP: 3840, HE: 1830, SMK: 1500, m2: 1800, bow: 914 },
    RANGE_SHOW: 1.5,
    MAX: 14 /* the nearest so many enemies get rings (each is a short flight a frame) */,
    H: 0.02 /* the flight's step, s */,
  },
  cv: null,
  q: new Map() /* each enemy's last aim point for each in-game gun: the next frame's first guess, so one or two flights settle it */,
};
/* the in-game gun the player is on now, with what its rings need: its round (R), its muzzle (o), its own motion added to the round (vs) */
function ringGun() {
  if (camMode != 1 || PHOTO.on || ROAM.on || !started || paused || crashed || FM.use('rings')) return null;
  const hand = typeof sarmHand === 'function' ? sarmHand() : null,
    st = STATION.stn,
    sub = STATION.sub;
  if (gsightOn()) {
    if (!UI.vis('ring75')) return null;
    const id = G75.loaded || G75.loading || G75.call;
    return { key: id, R: G75.R[id], o: g75Muzzle(V_()), vs: TANK.toW(V_().set(1, 0, 0)).multiplyScalar(DRV.v) };
  }
  if (!UI.vis('ringMG') || (hand && hand !== '.50')) return null;
  if (st === 3 && sub === 1 && TANK.f50) {
    const o = V_();
    mg50Muzzle(o, V_());
    return { key: 'm2', R: MG.R.m2, o, vs: V_() };
  }
  if (st === 5 && sub === 1) {
    const a = MG_AT.bow;
    return { key: 'bow', R: MG.R.bow, o: TANK.toW(V_().set(a[0], a[1], a[2])).add(pos), vs: V_(), arc: true };
  }
  return null;
}
/* where to point (out) for the round to meet a target at tp moving at tv: fly it at a guess, take the miss where it reaches his range,
   move the guess by the miss, again (warm-started from last frame's, so usually once or twice). False when it cannot reach him */
function ringAim(G, tp, tv, out) {
  const R = G.R,
    o = G.o,
    sp = V_(),
    sv = V_(),
    p0 = V_(),
    miss = V_(),
    fut = V_(),
    h = RING.S.H;
  for (let it = 0; it < 6; it++) {
    sp.copy(o);
    sv.copy(out).sub(o).normalize().multiplyScalar(R.mv).add(G.vs);
    let hit = false;
    for (let t = h; t < 30; t += h) {
      p0.copy(sp);
      BAL.step(sp, sv, R.k, h);
      fut.copy(tp).addScaledVector(tv, t);
      const rS = Math.hypot(sp.x - o.x, sp.z - o.z),
        rT = Math.hypot(fut.x - o.x, fut.z - o.z);
      if (rS >= rT) {
        const r0 = Math.hypot(p0.x - o.x, p0.z - o.z),
          u = rS > r0 ? Math.max(0, Math.min(1, (rT - r0) / (rS - r0))) : 1;
        miss.copy(fut).sub(p0.lerp(sp, u));
        hit = true;
        break;
      }
      if (sv.y < 0 && sp.y < fut.y - 300) break /* falling far below him: out of reach */;
    }
    if (!hit) return false;
    out.add(miss);
    if (miss.length() < 0.25) return true;
  }
  return true;
}
/* can the crew see him: the ground between the eye and the target (sampled along the line) */
function ringSeen(e, p) {
  for (let i = 1; i < 16; i++) {
    const f = i / 16,
      x = e.x + (p.x - e.x) * f,
      z = e.z + (p.z - e.z) * f;
    if (BA.GH(x, z) > e.y + (p.y - e.y) * f + 0.4) return false;
  }
  return true;
}
/* each frame, over the view (and over the sights' black field) */
function ringHud() {
  if (!RING.cv) {
    const c = document.createElement('canvas');
    c.id = 'tkRing';
    c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:5' /* over the sights (made before it) */;
    document.body.appendChild(c);
    RING.cv = c;
  }
  const c = RING.cv,
    G = ringGun();
  if (!G) {
    if (c.dataset.on) c.getContext('2d').clearRect(0, 0, c.width, c.height), delete c.dataset.on;
    return;
  }
  c.dataset.on = 1;
  if (c.width !== innerWidth || c.height !== innerHeight) (c.width = innerWidth), (c.height = innerHeight);
  const g = c.getContext('2d'),
    W = c.width,
    H = c.height,
    eye = cam.position,
    eff = RING.S.eff[G.key],
    now = WT /* the game's clock (it stops when paused), not the wall's: his speed is measured in game seconds */,
    fw = G.arc ? TANK.toW(V_().set(1, 0, 0)) : null;
  g.clearRect(0, 0, W, H);
  /* the enemies in reach, nearest first; each one's aim point steadied (his middle) and his speed measured over the frames */
  const L = [];
  for (const t of T) {
    if (t.dead || t.side !== 'jp' || !t.c || (t.m && !t.m.visible)) continue;
    const d = t.c.distanceTo(eye);
    if (d > eff * RING.S.RANGE_SHOW) continue;
    L.push([d, t]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const rd = Math.min(W, H) * 0.028,
    drawn = [],
    q = V_();
  g.lineWidth = 2.5;
  for (const [d, t] of L.slice(0, RING.S.MAX)) {
    const p = t.ringP || (t.ringP = V_()),
      v = t.ringV || (t.ringV = V_());
    p.copy(t.c);
    p.y += t.type === 'cave' ? 0 : Math.max(0.6, (t.s1 || 1.6) * 0.5);
    if (t.ringT && now > t.ringT && now - t.ringT < 0.5) {
      const dt = now - t.ringT,
        k = Math.min(1, dt * 3),
        vx = (p.x - t.ringL.x) / dt,
        vz = (p.z - t.ringL.z) / dt;
      if (Math.hypot(vx, vz) > 40) v.set(0, 0, 0) /* a jump (placed afresh at a mission's start), not his speed */;
      else (v.x += (vx - v.x) * k), (v.z += (vz - v.z) * k), (v.y = 0);
    } else v.set(0, 0, 0);
    (t.ringL || (t.ringL = V_())).copy(p);
    t.ringT = now;
    if (!ringSeen(eye, p)) continue;
    if (fw && V_().copy(p).sub(G.o).normalize().dot(fw) < Math.cos((25 * Math.PI) / 180)) continue /* outside the bow gun's arc */;
    const far = d > eff,
      mk = G.key + ':' + T.indexOf(t);
    let out = far;
    if (!far) {
      const a = RING.q.get(mk);
      q.copy(a && a.distanceTo(p) < 60 ? a : p);
      if (ringAim(G, p, v, q)) {
        RING.q.set(mk, q.clone());
        /* the ring where the sight's line must lie: parallel to the bore's, so along the muzzle-to-aim-point line from the eye */
        q.sub(G.o).normalize().multiplyScalar(500).add(eye);
      } else out = true;
    }
    if (out) q.copy(p);
    const s = q.project(cam);
    if (s.z > 1 || Math.abs(s.x) > 1.1 || Math.abs(s.y) > 1.1) continue;
    const x = ((s.x + 1) / 2) * W,
      y = ((1 - s.y) / 2) * H;
    if (drawn.some(([x0, y0, o0]) => o0 === out && Math.hypot(x - x0, y - y0) < rd * 1.2)) continue;
    drawn.push([x, y, out]);
    g.strokeStyle = out ? 'rgba(190,190,190,0.85)' : 'rgba(255,170,40,0.95)' /* grey: beyond the in-game gun's range */;
    g.beginPath();
    g.arc(x, y, rd, 0, Math.PI * 2);
    g.moveTo(x - rd * 0.25, y);
    g.lineTo(x + rd * 0.25, y);
    g.moveTo(x, y - rd * 0.25);
    g.lineTo(x, y + rd * 0.25);
    g.stroke();
  }
}
