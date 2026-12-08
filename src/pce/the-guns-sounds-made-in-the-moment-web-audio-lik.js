function gunFire(G, i) {
  const s = G.s,
    mz = G.m.d.muzzles[i],
    p = G.m.el.localToWorld(new V(mz[0], mz[1], mz[2])),
    d = GUN.V[0].set(1, 0, 0).transformDirection(G.m.el.matrixWorld);
  d.x += (Math.random() - 0.5) * 2 * s.spread;
  d.y += (Math.random() - 0.5) * 2 * s.spread;
  d.z += (Math.random() - 0.5) * 2 * s.spread;
  d.normalize();
  GUN.B.push({ p, v: d.clone().multiplyScalar(s.mv).add(vel), t: 0, r: 0, s, a: p.clone(), own: G === GUN.cur });
  G.rec = s.rec;
  G.fl[i].visible = true;
  G.fl[i].material.rotation = Math.random() * 6;
  G.flT = 0.05;
  if (FM.use('smoke')) gunFx(GUN.V[1].copy(p).addScaledVector(d, s.flash * 0.6), 0xb8b8b4, s.flash * 0.6, s.flash * 3, 1.2 + s.flash * 0.4, 0.4, false); /* muzzle smoke: Hardcore only (in game mode smoke never hides the target) */
  gunSnd(G.id, null, 1);
}
