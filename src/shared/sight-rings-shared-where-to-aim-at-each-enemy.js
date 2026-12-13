/* THE SIGHT RINGS, SHARED (the user's, 2026-12-12: "a targeting reticle ... that takes into account drop and speed, switchable like the
   other games' sight rings"; first the PCE-842's, then the M4A3's copy of them, made one here for every simulator). At the in-game gun
   the player is on, an orange ring with a small cross on every enemy in its reach: put the sight (or the view's centre) in the ring and
   the round meets him. A grey ring, on the enemy himself, when he is beyond the in-game gun's effective range. Rings close together
   (boats rafted at a mole, a gun and its crew) are drawn once. Each simulator says which in-game gun is manned and which enemies are in
   reach; this piece has what they share:
     RINGS.aim(G, tp, tv, out)   where the bore must point for the round to meet a target at tp moving at tv: the round flown by the
                                 world's one drag law (BAL: its drag and its drop) from the muzzle G.o with the in-game gun's own motion
                                 G.vs added, G.R its round { mv, k }; out holds the guess (warm-started) and gets the answer. False when
                                 it cannot reach him
     RINGS.steady(t, p, now, rate, jump)  a target's speed, measured from its aim point p frame to frame (game seconds) and smoothed;
                                 a jump faster than `jump` m/s (placed afresh) reads as standing still; kept on t (ringV, ringL, ringT)
     RINGS.canvas(c)             the overlay canvas sized to the window and cleared: { g, W, H, rd } (rd the ring's radius)
     RINGS.off(c)                cleared and marked off
     RINGS.put(g, W, H, q, out, drawn, rd)  one ring at world point q (projected through the camera); grey when out
   The switches are each simulator's Display options > Sight rings (one per in-game gun, on by default); Hardcore 'rings' takes them
   all away (Hardcore is always realistic: the crews had no such aid). RINGS.S: the settings, in one place. */
const RINGS = {
  S: {
    H: 0.02 /* the flight's step, s */,
    col: 'rgba(255,170,40,0.95)',
    grey: 'rgba(190,190,190,0.85)' /* beyond the in-game gun's range */,
    rd: 0.028 /* the ring's radius, of the window's smaller side */,
    lw: 2.5,
  },
};
RINGS.aim = (G, tp, tv, out) => {
  const R = G.R,
    o = G.o,
    sp = new THREE.Vector3(),
    sv = new THREE.Vector3(),
    p0 = new THREE.Vector3(),
    miss = new THREE.Vector3(),
    fut = new THREE.Vector3(),
    h = RINGS.S.H;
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
};
RINGS.steady = (t, p, now, rate, jump) => {
  const v = t.ringV || (t.ringV = new THREE.Vector3());
  if (t.ringT && now > t.ringT && now - t.ringT < 0.5) {
    const dt = now - t.ringT,
      k = Math.min(1, dt * rate),
      vx = (p.x - t.ringL.x) / dt,
      vz = (p.z - t.ringL.z) / dt;
    if (jump && Math.hypot(vx, vz) > jump) v.set(0, 0, 0);
    else (v.x += (vx - v.x) * k), (v.z += (vz - v.z) * k), (v.y = 0);
  } else v.set(0, 0, 0);
  (t.ringL || (t.ringL = new THREE.Vector3())).copy(p);
  t.ringT = now;
  return v;
};
RINGS.canvas = (c) => {
  c.dataset.on = 1;
  if (c.width !== innerWidth || c.height !== innerHeight) (c.width = innerWidth), (c.height = innerHeight);
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.lineWidth = RINGS.S.lw;
  return { g, W: c.width, H: c.height, rd: Math.min(c.width, c.height) * RINGS.S.rd };
};
RINGS.off = (c) => {
  if (c.dataset.on) c.getContext('2d').clearRect(0, 0, c.width, c.height), delete c.dataset.on;
};
RINGS.put = (g, W, H, q, out, drawn, rd) => {
  const s = q.clone().project(cam);
  if (s.z > 1 || Math.abs(s.x) > 1.1 || Math.abs(s.y) > 1.1) return false;
  const x = ((s.x + 1) / 2) * W,
    y = ((1 - s.y) / 2) * H;
  if (drawn.some(([x0, y0, o0]) => o0 === out && Math.hypot(x - x0, y - y0) < rd * 1.2)) return false;
  drawn.push([x, y, out]);
  g.strokeStyle = out ? RINGS.S.grey : RINGS.S.col;
  g.beginPath();
  g.arc(x, y, rd, 0, Math.PI * 2);
  g.moveTo(x - rd * 0.25, y);
  g.lineTo(x + rd * 0.25, y);
  g.moveTo(x, y - rd * 0.25);
  g.lineTo(x, y + rd * 0.25);
  g.stroke();
  return true;
};
/* a ring overlay canvas of the simulator's own (made once, over the view) */
RINGS.make = (id) => {
  let c = document.getElementById(id);
  if (!c) {
    c = document.createElement('canvas');
    c.id = id;
    c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:5';
    document.body.appendChild(c);
  }
  return c;
};
