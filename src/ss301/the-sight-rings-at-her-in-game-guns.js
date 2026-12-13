/* THE SIGHT RINGS AT HER IN-GAME GUNS (the user's, 2026-12-12: an aiming reticle that allows for drop and target speed, switchable like
   the other games' sight rings; the shared rings, RINGS). At station 8: the 5"/25 against ships and boats, the 40 mm and the 20 mm
   against ships and the Bettys. Each ring is the round's own flight (BAL, her guns' figures in GSPEC), the time it takes, the target's
   motion over that time (measured frame to frame) and her own (the rounds leave with her speed). Beyond the in-game gun's effective
   range a grey ring on the target itself. The torpedoes are aimed by the TDC, not by a ring: none at the periscope.
   The 5"/25 is laid by its range setting (PgUp / PgDn), as the PCE's 3"/50 is: in game mode the sight-setter ranges the target nearest
   the pointer's line (sgunAutoRange, every step at the gun) and each ring is drawn for the sight as it will stand when he is on that
   target; Hardcore 'range' leaves the setting to the player and the rings sit where the set range puts them.
   The switches: Display options > Sight rings (the 5"/25, the 40 mm, the 20 mm), on by default, the same as the PCE's; Hardcore
   'rings' takes them away. SRING.S: the settings, in one place. */
const SRING = {
  S: {
    eff: { '5in25': 13250 /* its full range, 14,500 yd */, '40s': 3650 /* to its tracer burn-out, as the PCE's */, '20': 914 /* 1,000 yd */ },
    SHOW: 1.5 /* targets out to this many times the range get a (grey) ring */,
    MAX: 12,
  },
  cv: null,
  q: new Map(),
};
/* the in-game gun the player is on, and what its rings need */
function sringGun() {
  if (camMode != 1 || orbitOn || PHOTO.on || ROAM.on || !started || paused || crashed || FM.use('rings') || STATION.stn !== 8) return null;
  if (subUnder() || SUBP.d > 1) return null;
  const id = STATION.sub === 0 ? '5in25' : STATION.sub === 1 ? '40s' : '20';
  if (!UI.vis('ring' + id) || !SUB.gm || !SUB.gm[id]) return null;
  return { id, R: GSPEC[id], o: subMuzzle(id), vs: vel.clone() };
}
/* the targets in reach: every enemy ship and boat (at her waterline, 2 m up), and for the AA the Bettys */
function sringTargets(G, eye, now) {
  const L = [],
    lim = SRING.S.eff[G.id] * SRING.S.SHOW;
  for (const s of SHIPPING.L) {
    if (!s.t || s.t.dead || !s.m.visible) continue;
    const p = s.ringP || (s.ringP = new THREE.Vector3());
    p.set(s.m.position.x, OCEAN.Y + 2, s.m.position.z);
    const v = RINGS.steady(s, p, now, 1.5, 60);
    if (p.distanceTo(eye) < lim) L.push([p, v]);
  }
  if (G.id !== '5in25')
    for (const a of SAIR.L) {
      if (a.mode === 'down') continue;
      const v = RINGS.steady(a, a.p, now, 3, 400);
      if (a.p.distanceTo(eye) < lim) L.push([a.p, v]);
    }
  return L.sort((x, y) => x[0].distanceTo(eye) - y[0].distanceTo(eye)).slice(0, SRING.S.MAX);
}
function sringHud() {
  if (!SRING.cv) SRING.cv = RINGS.make('subRing');
  const c = SRING.cv,
    G = sringGun();
  if (!G) return RINGS.off(c);
  const { g, W, H, rd } = RINGS.canvas(c),
    eye = cam.position,
    now = WT,
    eff = SRING.S.eff[G.id],
    drawn = [],
    q = new THREE.Vector3();
  for (const [p, v] of sringTargets(G, eye, now)) {
    let out = p.distanceTo(eye) > eff;
    if (!out) {
      const a = SRING.q.get(p);
      q.copy(a && a.distanceTo(p) < 80 ? a : p);
      if (RINGS.aim(G, p, v, q)) {
        SRING.q.set(p, q.clone());
        /* along the muzzle-to-aim-point line from the eye; the 5"/25's line of sight lies its range's superelevation below the bore */
        const d = q.clone().sub(G.o);
        if (G.id === '5in25') {
          const R = FM.use('range') ? SGUN.rng * 0.9144 : Math.hypot(q.x - eye.x, q.z - eye.z),
            se = gunSE(GSPEC['5in25'], R);
          d.applyAxisAngle(new THREE.Vector3(d.x, 0, d.z).cross(new THREE.Vector3(0, 1, 0)).normalize(), -se);
        }
        q.copy(eye).add(d.normalize().multiplyScalar(500));
      } else out = true;
    }
    if (out) q.copy(p);
    RINGS.put(g, W, H, q, out, drawn, rd);
  }
}
/* game mode: the 5"/25's sight-setter ranges the target nearest the pointer's line of sight (as the PCE's does) */
function sgunAutoRange() {
  if (FM.use('range')) return;
  const D = new THREE.Vector3();
  cam.getWorldDirection(D);
  let best = null,
    bc = Math.cos((6 * Math.PI) / 180);
  for (const s of SHIPPING.L) {
    if (!s.t || s.t.dead) continue;
    const r = new THREE.Vector3(s.m.position.x - pos.x, 0, s.m.position.z - pos.z),
      d = r.length();
    if (d > 15000) continue;
    const c = new THREE.Vector3(D.x, 0, D.z).normalize().dot(r.normalize());
    if (c > bc) (bc = c), (best = d);
  }
  if (best) SGUN.rng = Math.max(200, Math.round(best / 0.9144));
}
