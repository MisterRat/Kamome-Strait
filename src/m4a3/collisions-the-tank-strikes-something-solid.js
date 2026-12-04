/* COLLISIONS, the M4A3: her solid body for the collision layer (PHYS). Something solid ahead of her (or astern, backing) stops her
   (a building, a vehicle, a parked aircraft, a tower); what she drives into takes the blow (PHYS: a light vehicle rammed is
   wrecked). The coral walls are solid the same way (CORAL.mesh), the battle area's included. Something within about 70 degrees of her
   nose (or of her tail, backing) stops her and she is eased back off it; touching it beside her she can still slide along it. A coral
   wall gives way to her (CORAL.breach): struck at more than 2 m/s, or pushed for a moment with the accelerator down. */
SIMS.add({
  id: 'm4a3',
  body: () =>
    TANK.mesh
      ? {
          o: TANK.mesh,
          m: 31600,
          name: 'M4A3',
          D: 2,
          hit: (o, info) => tankBump(info, true),
          touch: (o, info) => tankBump(info, false),
        }
      : null,
});
function tankBump(info, first) {
  if (!info.p) return;
  const fx = -Math.sin(TANK.hdg),
    fz = -Math.cos(TANK.hdg),
    dx = info.p.x - pos.x,
    dz = info.p.z - pos.z,
    l = Math.hypot(dx, dz) || 1,
    ahead = (dx * fx + dz * fz) / l;
  if ((ahead > 0.3 && DRV.v > 0) || (ahead < -0.3 && DRV.v < 0)) {
    /* a coral wall gives (the user's, 2026-12-03): 31.6 t at walking pace or more breaks a dry-stone wall of coral blocks 1-1.5 m
       high open, a gap about 4 m wide, and she goes on, slowed; driven slowly against it she pushes, and after about a second and a
       half of the engine against it (the accelerator well down) it goes */
    if (info.name === 'WALL' && typeof CORAL !== 'undefined' && CORAL.breach) {
      const hard = Math.abs(DRV.v) > 2 || (TANK.pushN = (first ? 0 : TANK.pushN || 0) + 1) > 90 * Math.max(0.4, 1 - Math.abs(DRV.thr || 0));
      if (hard && CORAL.breach(info.p, 4.2)) {
        TANK.pushN = 0;
        DRV.v *= 0.45;
        DRV.walls = (DRV.walls || 0) + 1;
        SND.boom(info.p, 0.5);
        for (let i = 0; i < 8; i++) fxAdd(info.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0.6 + Math.random(), (Math.random() - 0.5) * 4)), 0xc8bfa8, 1.5, 6, 2.5, 0.9, false);
        note('THROUGH THE WALL');
        return;
      }
      if (!hard && DRV.thr > 0.3) {
        DRV.v = 0;
        return;
      }
    }
    if (first && Math.abs(DRV.v) > 1) note('COLLISION - ' + (info.name || 'OBSTACLE')), (DRV.hits = (DRV.hits || 0) + 1) /* counted for the drills */;
    DRV.v = 0;
    pos.x -= (dx / l) * 0.03;
    pos.z -= (dz / l) * 0.03;
  }
}
