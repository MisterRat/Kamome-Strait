/* WALKER: a man on foot aboard, for Hardcore walking (the PCE-842's torpedoman along her deck, Roncador's crew through her compartments
   and up her ladders). Where he can stand is a list of lanes, each a segment [[x, y, z], [x, y, z]] in the vessel's own frame, y the
   deck under his feet: he may be within r of a lane's line seen from above, on a lane whose deck at that point is within a step of his
   feet (decks one over another, the conning tower over the control room, never mix). A steep lane is a ladder: he climbs it at about
   0.6 m a second, whichever way he is facing along it.
     WALKER.input()                              {fw, sd, run}: W / S, A / D (the controller's stick and the touch stick too), Shift
     WALKER.on(L, x, y, z, r, ok)                the lane he would stand on there ({y, s (its slope), i}) or null; ok(lane, yLane, y):
                                                 optional, false shuts a lane to him (a hatch shut when she is down)
     WALKER.step(L, P, fx, fz, fw, sd, sp, dt, r, ok)
                                                 moves P {x, y, z} at sp m/s, forward (fx, fz) a unit vector: along a wall he slides;
                                                 returns the distance he went
     WALKER.snap(L, x, y, z)                     the nearest point on any lane at his deck's height, [x, y, z] */
const WALKER = {
  STEP: 0.6,
  input() {
    return {
      fw: kb('thrUp') - kb('thrDn') + (pad.ly ? -pad.ly : 0) - TC.oP,
      sd: kb('rollR') - kb('rollL') + TC.oR,
      run: !!(keys.ShiftLeft || keys.ShiftRight),
    };
  },
  /* the foot of (x, z) on lane i: [t, the squared distance across, the lane's deck there] */
  foot(A, B, x, z) {
    const dx = B[0] - A[0],
      dz = B[2] - A[2],
      L2 = dx * dx + dz * dz,
      t = L2 > 1e-9 ? Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[2]) * dz) / L2)) : 0,
      ex = x - (A[0] + dx * t),
      ez = z - (A[2] + dz * t);
    return [t, ex * ex + ez * ez, A[1] + (B[1] - A[1]) * t, L2];
  },
  on(L, x, y, z, r, ok) {
    let best = null,
      bd = r * r;
    for (let i = 0; i < L.length; i++) {
      const [A, B] = L[i],
        [, e2, yl, L2] = WALKER.foot(A, B, x, z);
      if (e2 < bd && Math.abs(yl - y) < WALKER.STEP && (!ok || ok(L[i], yl, y))) (bd = e2), (best = { y: yl, s: L2 > 1e-9 ? Math.abs(B[1] - A[1]) / Math.sqrt(L2) : 99, i });
    }
    return best;
  },
  step(L, P, fx, fz, fw, sd, sp, dt, r, ok) {
    const n = Math.hypot(fw, sd);
    if (!n) return 0;
    const h = WALKER.on(L, P.x, P.y, P.z, r, ok),
      k = h && h.s > 1 ? 0.4 / h.s : 1 /* on a ladder: the rungs, slowly */,
      d = sp * dt * k,
      dx = ((fx * fw - fz * sd) / n) * d,
      dz = ((fz * fw + fx * sd) / n) * d;
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]]) {
      if (!mx && !mz) continue;
      const g = WALKER.on(L, P.x + mx, P.y, P.z + mz, r, ok);
      if (g) return (P.x += mx), (P.z += mz), (P.y = g.y), Math.hypot(mx, mz) / k;
    }
    return 0;
  },
  snap(L, x, y, z) {
    let best = null,
      bd = 1e9;
    for (const [A, B] of L) {
      const [t, e2, yl] = WALKER.foot(A, B, x, z);
      if (Math.abs(yl - y) < WALKER.STEP && e2 < bd) (bd = e2), (best = [A[0] + (B[0] - A[0]) * t, yl, A[2] + (B[2] - A[2]) * t]);
    }
    return best;
  },
};
