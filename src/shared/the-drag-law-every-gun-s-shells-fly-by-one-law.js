/* THE DRAG LAW: every gun's shells in the world fly by this one law (the PCE's 3"/50, 40 mm and 20 mm, the coast guns, the tank's
   75 mm, the platoon's). A shell slows by k times its speed each second (k its own drag factor, fitted to its range table), the air
   thinning with height above the sea (scale height 9,145 m), and it falls at g. It was copied in each gun's code (the PCE's GSPEC,
   the coast guns' coastFly, the tank's G75); these are those copies made one (the PCE plays the same: the same sums in the same order).
     BAL.k(k, y, v)                        the slowing per second at height y (m, clamped at the sea's 0) and speed v
     BAL.step(p, v, k, h)                  one step of h s for a shell at p with velocity v (THREE.Vector3s, changed in place);
                                           returns its speed before the step
     BAL.fly(mv, k, el, y0, floor, h, tmax)  a flight in the vertical plane from height y0 at elevation el (rad): { x, t } where it comes
                                           down through floor (falling), or at tmax seconds
     BAL.at(mv, k, el, d, h)               the height (from the muzzle's) at which a shell fired at el is d metres on, flat */
const BAL = {
  G: 9.81,
  H: 9145,
  k: (k, y, v) => k * Math.exp(-Math.max(0, y) / 9145) * v,
  step(p, v, k, h) {
    const sp = v.length(),
      kk = BAL.k(k, p.y, sp);
    v.multiplyScalar(1 - kk * h);
    v.y -= 9.81 * h;
    p.addScaledVector(v, h);
    return sp;
  },
  fly(mv, k, el, y0, floor, h, tmax) {
    let x = 0,
      y = y0,
      vx = mv * Math.cos(el),
      vy = mv * Math.sin(el),
      t = 0;
    while (t < tmax) {
      const kk = BAL.k(k, y, Math.hypot(vx, vy));
      vx -= kk * vx * h;
      vy -= (kk * vy + 9.81) * h;
      x += vx * h;
      y += vy * h;
      t += h;
      if (y < floor && vy < 0) break;
    }
    return { x, t };
  },
  at(mv, k, el, d, h) {
    let x = 0,
      y = 0,
      vx = mv * Math.cos(el),
      vy = mv * Math.sin(el);
    for (let t = 0; t < 12 && x < d; t += h) {
      const kk = BAL.k(k, y, Math.hypot(vx, vy));
      vx -= kk * vx * h;
      vy -= (kk * vy + 9.81) * h;
      x += vx * h;
      y += vy * h;
    }
    return y;
  },
};
