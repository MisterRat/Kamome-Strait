/* ---------- the working airfield: vehicles, ground crew and a taxiing fighter that move about the apron ---------- */
const AFLD = {
  a: [],
  /* opt: { stops: seconds to stand at each waypoint, hose: [x, z offset] } - a truck that stops beside each aircraft and runs a fuel hose out to it */
  add(P, pts, sp, wait, kind, opt) {
    /* a jointed walker (CREW_RIG) brings its own group; anything else is baked into one mesh */
    const m = P.rig ? P.root : new THREE.Mesh(new GX.Acc().add(P, GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    const y0 = (opt && opt.y) || 0.12; /* height of the ground it stands on (the island airfield is higher) */
    m.position.set(pts[0][0], y0, pts[0][1]);
    scene.add(m);
    const o = { y0, m, pts, sp, wait, kind, i: 1, dir: 1, w: wait * Math.random(), v: 0, yaw: 0, x: pts[0][0], z: pts[0][1], init: false, opt, at: 0, rig: P.rig ? P : null, walked: 0 };
    /* her outline for the others to keep clear of (COLL), and her place in the queue (the earlier added goes first) */
    const bb = new THREE.Box3().setFromObject(m);
    Object.assign(o, { hl: Math.max(0.3, (bb.max.x - bb.min.x) / 2), r: Math.max(0.3, (bb.max.z - bb.min.z) / 2), sea: false, mg: kind === 'walk' ? 0.4 : 1.5, prio: this.a.length + 1 });
    COLL.add(o);
    if (opt && opt.hose) {
      o.hs = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: 0x1b1b1a }));
      o.hs.visible = false;
      scene.add(o.hs);
    }
    this.a.push(o);
  },
  /* the repair-test routine: a fighter taxis to the hangar, stops, a mechanic walks out and inspects it, walks back in, and the fighter
     taxis out to a run-up spot for a test before coming back. cfg: path (run-up spot first, hangar stand last), door, spot, stand heading */
  addRepair(PP, MP, cfg) {
    const mk = (P, x, z) => {
      const m = P.rig ? P.root : new THREE.Mesh(new GX.Acc().add(P, GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
      m.position.set(x, 0.12, z);
      scene.add(m);
      return { m, ctl: true, init: false, v: 0, yaw: 0, x, z, pts: [[x, z]], rig: P.rig ? P : null, walked: 0 };
    };
    const P0 = cfg.path[0],
      pl = mk(PP, P0[0], P0[1]),
      man = mk(MP, cfg.door[0], cfg.door[1]);
    pl.kind = 'plane';
    man.kind = 'walk';
    Object.assign(pl, { hl: 4.9, r: 5.6, sea: false, mg: 2, prio: 0 }), Object.assign(man, { hl: 0.3, r: 0.3, sea: false, mg: 0.4, prio: 0 });
    COLL.add(pl), COLL.add(man);
    man.m.visible = false;
    this.a.push(pl, man);
    this.rp = { pl, man, cfg, ph: 6, t: 3, k: 1 };
  },
  /* one step of a scripted mover: turn toward the point, roll once lined up; true on arrival */
  mv(o, tx, tz, dt, sp, rate, walk) {
    const dx = tx - o.x,
      dz = tz - o.z,
      d = Math.hypot(dx, dz);
    if (d < 0.6) return true;
    let err = Math.atan2(-dz, dx) - o.yaw;
    err = Math.atan2(Math.sin(err), Math.cos(err));
    o.yaw += Math.max(-rate * dt, Math.min(rate * dt, err));
    const go = walk ? 1 : Math.max(0, 1 - Math.abs(err) / 0.7);
    o.v += (sp * go - o.v) * Math.min(1, 2.5 * dt);
    const st = Math.min(d, o.v * dt);
    o.x += (dx / d) * st;
    o.z += (dz / d) * st;
    o.m.position.set(o.x, (o.opt && o.opt.y ? o.opt.y : SURF(o.x, o.z)) + (walk && !o.rig ? Math.abs(Math.sin(this_t(o))) * 0.05 : 0), o.z); /* on the surface there: apron, taxiway, grass */
    if (o.rig) o.rig.step((o.walked += st), o.v), (o.mvd = true);
    o.m.rotation.y = o.yaw;
    return false;
  },
  repair(dt) {
    const R = this.rp;
    if (!R) return;
    const { pl, man, cfg } = R,
      path = cfg.path,
      last = path.length - 1;
    R.t += dt;
    const near = !crashed && pos.y < 20 && Math.hypot(pos.x - pl.x, pos.z - pl.z) < 40; /* give way to the player */
    if (R.ph === 0) {
      /* taxi in to the hangar stand */
      if (!near && this.mv(pl, path[R.k][0], path[R.k][1], dt, 5, 0.7)) {
        if (R.k === last) (R.ph = 1), (R.t = 0), (pl.v = 0);
        else R.k++;
      }
    } else if (R.ph === 1) {
      /* the engine stops; after a moment the mechanic comes out of the hangar */
      if (R.t > 2.5) {
        man.x = cfg.door[0];
        man.z = cfg.door[1];
        man.yaw = 0;
        man.m.visible = true;
        R.ph = 2;
      }
    } else if (R.ph === 2) {
      if (this.mv(man, cfg.spot[0], cfg.spot[1], dt, 1.4, 4, true)) (R.ph = 3), (R.t = 0), (man.yaw = cfg.face);
    } else if (R.ph === 3) {
      /* he looks the aircraft over */
      man.m.rotation.y = man.yaw;
      man.m.position.y = 0.12;
      if (R.t > 8) R.ph = 4;
    } else if (R.ph === 4) {
      if (this.mv(man, cfg.door[0], cfg.door[1], dt, 1.4, 4, true)) {
        man.m.visible = false;
        R.ph = 5;
        R.t = 0;
        R.k = last - 1;
      }
    } else if (R.ph === 5) {
      /* taxi out to the run-up spot */
      if (R.t > 2 && !near && this.mv(pl, path[R.k][0], path[R.k][1], dt, 5, 0.7)) {
        if (R.k === 0) (R.ph = 6), (R.t = 0), (pl.v = 0);
        else R.k--;
      }
    } else if (R.ph === 6) {
      /* a pause at the run-up spot (the engine test), then back in */
      if (R.t > 7) {
        R.ph = 0;
        R.k = 1;
      }
    }
  },
  /* a ship on a straight run of open water, found by searching rings around the airfield (deterministic) */
  addShip(P, L, r0, r1, sp, seed, yo, wy, c) {
    let k = seed * 7919 + 13;
    const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647),
      deep = (x, z) => HR(x, z) < -12;
    for (let tries = 0; tries < 500; tries++) {
      const a = rnd() * 6.2832,
        r = r0 + rnd() * (r1 - r0),
        d = rnd() * 3.1416,
        cx = (c ? c[0] : 0) + Math.cos(a) * r,
        cz = (c ? c[1] : 300) + Math.sin(a) * r /* round the airfield, or round a given centre (c: [x, z]) */,
        len = 1600 + rnd() * 1400,
        ux = Math.cos(d),
        uz = Math.sin(d);
      if (this.a.some((o) => o.kind === 'ship' && Math.hypot(o.pts[0][0] - cx, o.pts[0][1] - cz) < 1800)) continue;
      let ok = true;
      for (let i = 0; ok && i <= 13; i++) {
        const t = -len / 2 - 250 + (len + 500) * (i / 13),
          x = cx + ux * t,
          z = cz + uz * t;
        for (const l of [-250, 0, 250]) if (!deep(x - uz * l, z + ux * l)) ok = false;
      }
      if (!ok) continue;
      const pts = [
        [cx - ux * len * 0.5, cz - uz * len * 0.5],
        [cx + ux * len * 0.5, cz + uz * len * 0.5],
      ];
      const g = new GX.Acc();
      g.add(P, GX.xf(0, 0, 0, 0));
      const m = GX.far(new THREE.Mesh(g.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true })), Math.max(0.3, L / 120)) /* her distant form beyond 1 km */;
      const wk = shipWakeMesh(L / 78, wy === undefined ? -1.3 : wy); /* the same painted wake as the patrol boat, scaled to the ship (one shared texture) */
      m.add(wk);
      m.position.set(pts[0][0], yo === undefined ? -6.4 : yo, pts[0][1]);
      scene.add(m);
      const o = { m, pts, sp, wait: 0, kind: 'ship', y0: yo, i: 1, dir: 1, w: 0, v: sp, yaw: Math.atan2(-uz, ux), x: pts[0][0], z: pts[0][1], init: false, ph: rnd() * 6, L };
      /* she gives way to every other ship (COLL): her outline for the others, her margin */
      Object.assign(o, { hl: L / 2, r: L * 0.12, sea: true, mg: 10 + L * 0.3 });
      this.a.push(COLL.add(o));
      return true;
    }
    return false;
  },
  /* one step (st metres along the heading w) of a man or a vehicle, never into another: if the way is taken (whoever has the right of way: the other
     may be standing, having stopped for him) a man goes round, keeping to the side he began on, to starboard first, and never off the
     edge of what he walks on; a vehicle waits. Long shut in, he goes on to his next place, and a vehicle turns back; one on a round
     (loop) cannot, and is let by. o.dev is how far he has turned aside, for his heading */
  walk(o, w, st, dt) {
    const man = o.kind === 'walk',
      mg = man ? 0.25 : 0.6,
      to = (a) => {
        const x = o.x + Math.cos(w + a) * st,
          z = o.z - Math.sin(w + a) * st;
        if (COLL.intrudes(o, x, z, man ? w + a : o.yaw, mg)) return false;
        if (a && !(o.opt && o.opt.y) && Math.abs(SURF(x, z) - SURF(o.x, o.z)) > 0.4) return false;
        o.x = x;
        o.z = z;
        o.dev = a;
        return true;
      };
    o.stk = o.stk || 0;
    if (st <= 0) return;
    if (to(0)) return void (o.stk = Math.max(0, o.stk - dt * 0.5));
    o.stk += dt;
    if (man) {
      const s = o.sd || -1;
      if (to(s * 0.8) || to(s * 1.5)) return void (o.sd = s);
      if (to(-s * 0.8) || to(-s * 1.5)) return void (o.sd = -s);
    }
    o.v = 0;
    if (o.stk < (man ? 12 : 30)) return;
    o.stk = 0;
    if (o.opt && o.opt.loop) {
      if (man) o.i = (o.i + 1) % o.pts.length;
      else (o.x += Math.cos(w) * st), (o.z -= Math.sin(w) * st);
      return;
    }
    if (!man) o.dir = -o.dir;
    o.i += o.dir;
    if (o.i < 0 || o.i >= o.pts.length) (o.dir = -o.dir), (o.i += 2 * o.dir);
  },
  update(dt) {
    COLL.tick(); /* a new frame: every body's position is fetched afresh when it is looked at */
    SURF.settle(); /* once: every ground target down onto the roads, pads and aprons now that they are all built */
    for (const o of this.a) {
      if (!o.init) {
        o.init = true;
        o.m.matrixAutoUpdate = true; /* the scenery's matrices were frozen when it was built */
        if (o.hs) o.hs.matrixAutoUpdate = true;
      }
      if (o.ctl) continue; /* the repair routine drives these */
      if (o.tgt && o.tgt.dead) continue; /* destroyed: it stops where it is (VEH) */
      if (o.hs) {
        /* fuelling: while the truck stands at an aircraft a hose lies from its side to the wing root */
        const sp = o.pts[o.at],
          on = o.w > 0 && Math.hypot(sp[0] - o.x, sp[1] - o.z) < 1.5;
        o.hs.visible = on;
        if (on) {
          const ax = o.x + 1.3,
            az = o.z + 0.6,
            bx = o.opt.hose[0],
            bz = sp[1] + o.opt.hose[1],
            L = Math.hypot(bx - ax, bz - az);
          o.hs.position.set((ax + bx) / 2, 0.8, (az + bz) / 2);
          o.hs.scale.set(L, 1, 1);
          o.hs.rotation.y = Math.atan2(-(bz - az), bx - ax);
        }
      }
      const tg = o.pts[o.i],
        dx = tg[0] - o.x,
        dz = tg[1] - o.z,
        d = Math.hypot(dx, dz);
      let hold = o.w > 0;
      if (hold) o.w -= dt;
      /* give way to the player's aircraft, on the ground or just above it */
      if (o.kind !== 'ship' && !crashed && pos.y < 20 && Math.hypot(pos.x - o.x, pos.z - o.z) < (o.kind === 'plane' ? 40 : 26)) hold = true;
      const arr = o.kind === 'ship' ? Math.max(60, (1.3 * o.sp) / 0.07) : 0.6; /* a ship turns on a wide circle (0.07 rad/s) */
      if (d < arr && o.opt && o.opt.loop) {
        o.i = (o.i + 1) % o.pts.length; /* a patrol: round and round */
        continue;
      }
      if (d < arr) {
        if (o.opt) o.at = o.i; /* arrived at this waypoint */
        o.i += o.dir;
        if (o.i < 0 || o.i >= o.pts.length) {
          o.dir = -o.dir;
          o.i += 2 * o.dir;
          o.w = o.wait * (0.6 + 0.8 * Math.random());
        } else if (o.opt && o.opt.stops) o.w = o.opt.stops * (0.8 + 0.4 * Math.random());
        continue;
      }
      /* turn toward the next point, and only roll forward once roughly lined up */
      let want = Math.atan2(-dz, dx),
        av = null;
      if (o.kind === 'ship') {
        /* give way (COLL): steer clear of any ship, boat or mooring in her way, slow if she must */
        av = COLL.avoid(o, Math.max(6 * o.hl, o.v * 45));
        want += av.turn;
      } else {
        want += o.dev || 0; /* turned aside to go round somebody (walk) */
        /* a vehicle or a man waits while anything is in the way (anything fixed, or anyone ahead of it in the queue) */
        const q = COLL.look(o, o.v * 3 + 4 + o.hl);
        if (q && (q.o.fixed || q.o.prio == null || q.o.prio < o.prio) && q.d < o.hl + 3 + q.o.r) hold = true;
      }
      let err = want - o.yaw;
      err = Math.atan2(Math.sin(err), Math.cos(err));
      const rate = o.kind === 'ship' ? 0.07 : o.kind === 'walk' ? 4 : o.kind === 'plane' ? 0.7 : 1.4;
      const ty = o.yaw + Math.max(-rate * dt, Math.min(rate * dt, err));
      /* a vehicle does not swing its tail into somebody beside it: it waits for him to move on (8 s at most) */
      if ((o.kind === 'veh' || o.kind === 'plane') && (o.swg || 0) < 8 && COLL.intrudes(o, o.x, o.z, ty, 0.3)) (o.swg = (o.swg || 0) + dt), (hold = true);
      else {
        o.yaw = ty;
        o.swg = Math.max(0, (o.swg || 0) - dt * 0.2);
      }
      const go = hold ? 0 : o.kind === 'ship' ? av.slow : Math.max(0, 1 - Math.abs(err) / 0.7);
      o.v += (o.sp * go - o.v) * Math.min(1, (o.kind === 'ship' ? 0.6 : 2.5) * dt);
      if (o.kind === 'ship') {
        /* a ship sails where she heads */
        o.x += Math.cos(o.yaw) * o.v * dt;
        o.z -= Math.sin(o.yaw) * o.v * dt;
      } else {
        o.dev = 0;
        this.walk(o, Math.atan2(-dz, dx), Math.min(d, o.v * dt), dt);
      }
      if (o.kind === 'ship') {
        /* she rides the ocean's waves (RIDE): the sample points from her length (0.43 x) and her sides 0.08 x it (0.45 of a beam about 0.18 of her length), roll period by size */
        if (!o.ride) {
          const L = o.L || 56;
          o.ride = RIDE.make(0.43 * L, 0.08 * L, L < 35 ? 4 : 8);
        }
        RIDE.step(o.ride, o.x, o.z, Math.cos(o.yaw), -Math.sin(o.yaw), dt, 0);
        o.m.position.set(o.x, (o.y0 === undefined ? -6.4 : o.y0) + o.ride.hv, o.z);
        o.m.rotation.set(o.ride.ro, o.yaw, o.ride.pi, 'YXZ');
        /* her hull in the sea (OCEAN.hull) for the classes it has outlines for: the water stays out of her above the waterline */
        if (o.hull === undefined) o.hull = typeof OCEAN !== 'undefined' && (o.L === 56.2 || o.L === 24.4) ? OCEAN.hull({ kind: o.L > 40 ? 'pce' : 'pt', cut: 'deck' }) : null;
        if (o.hull) OCEAN.place(o.hull, o.x, o.z, Math.cos(o.yaw), -Math.sin(o.yaw), o.v, o.m.position.y, 0);
        continue;
      }
      o.m.position.set(o.x, (o.opt && o.opt.y ? o.y0 : SURF(o.x, o.z)) + (o.kind === 'walk' && !o.rig ? Math.abs(Math.sin(this_t(o))) * 0.05 : 0), o.z);
      if (o.rig) o.rig.step((o.walked += o.v * dt), o.v); /* legs and arms in step with the ground it covers */
      o.m.rotation.y = o.yaw;
    }
    this.repair(dt);
    /* the mechanic, when the script has him stand: he eases to attention */
    const mn = this.rp && this.rp.man;
    if (mn && mn.rig) {
      if (!mn.mvd) mn.rig.step(mn.walked, 0);
      mn.mvd = false;
    }
  },
};
let _afT = 0;
function this_t(o) {
  return o.x * 2.2 + o.z * 2.2 + _afT;
}
