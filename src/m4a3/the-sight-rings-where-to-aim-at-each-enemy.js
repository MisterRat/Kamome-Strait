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
   (Hardcore is always realistic: the crews had no such aid). RING.S: the tank's settings, in one place; the flight, the steadying and
   the drawing are the shared rings' (shared/sight-rings-shared-where-to-aim-at-each-enemy.js, RINGS) since M4A3 0.73. */
const RING = {
  S: {
    /* the effective ranges (m): the 75's reticle runs to 4,200 yd for AP, its HE marks to 2,000 yd; smoke about 1,500 m; the .50 about
       1,800 m; the .30 about 1,000 yd. Rings are shown for enemies out to RANGE_SHOW times that (the farther ones grey) */
    eff: { AP: 3840, HE: 1830, SMK: 1500, m2: 1800, bow: 914 },
    RANGE_SHOW: 1.5,
    MAX: 14 /* the nearest so many enemies get rings (each is a short flight a frame) */,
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
  if (!RING.cv) RING.cv = RINGS.make('tkRing') /* over the sights (made before it) */;
  const c = RING.cv,
    G = ringGun();
  if (!G) return RINGS.off(c);
  const { g, W, H, rd } = RINGS.canvas(c),
    eye = cam.position,
    eff = RING.S.eff[G.key],
    now = WT /* the game's clock (it stops when paused), not the wall's: his speed is measured in game seconds */,
    fw = G.arc ? TANK.toW(V_().set(1, 0, 0)) : null;
  /* the enemies in reach, nearest first; each one's aim point steadied (his middle) and his speed measured over the frames */
  const L = [];
  for (const t of T) {
    if (t.dead || t.side !== 'jp' || !t.c || (t.m && !t.m.visible)) continue;
    const d = t.c.distanceTo(eye);
    if (d > eff * RING.S.RANGE_SHOW) continue;
    L.push([d, t]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const drawn = [],
    q = V_();
  for (const [d, t] of L.slice(0, RING.S.MAX)) {
    const p = t.ringP || (t.ringP = V_());
    p.copy(t.c);
    p.y += t.type === 'cave' ? 0 : Math.max(0.6, (t.s1 || 1.6) * 0.5);
    const v = RINGS.steady(t, p, now, 3, 40) /* over 40 m/s: a jump (placed afresh at a mission's start), not his speed */;
    if (!ringSeen(eye, p)) continue;
    if (fw && V_().copy(p).sub(G.o).normalize().dot(fw) < Math.cos((25 * Math.PI) / 180)) continue /* outside the bow gun's arc */;
    const far = d > eff,
      mk = G.key + ':' + T.indexOf(t);
    let out = far;
    if (!far) {
      const a = RING.q.get(mk);
      q.copy(a && a.distanceTo(p) < 60 ? a : p);
      if (RINGS.aim(G, p, v, q)) {
        RING.q.set(mk, q.clone());
        /* the ring where the sight's line must lie: parallel to the bore's, so along the muzzle-to-aim-point line from the eye */
        q.sub(G.o).normalize().multiplyScalar(500).add(eye);
      } else out = true;
    }
    if (out) q.copy(p);
    RINGS.put(g, W, H, q, out, drawn, rd);
  }
}
