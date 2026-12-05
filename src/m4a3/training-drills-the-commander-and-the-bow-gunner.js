/* TRAINING DRILLS: THE COMMANDER AND THE BOW GUNNER (PLAN_M4A3_Sherman_Tank 11; T4), on Buckner Range, in the shared drill framework
   (picked from the Missions menu). The commander's drills are run from his orders box (G: the driver's orders, the gunner's fire
   commands), the AI crew doing the rest.
     firecmd    (station 1) Fire commands: five boards come up one at a time, 400 to 1,200 yd; look at each (the cross), give the fire
                command, correct the gunner until it is down. Scored on the hits, the time to give each command, the rounds.
     orders     (station 1) Driving orders: bring her to the board 300 yd down range and stop beside it, by orders to the AI driver
                (or a route laid on the map board). Scored on the time, the collisions, how near she stops.
     fifty      (the loader head out, station 3's second view: the .50 is out of the commander's reach) The .50: four boards at 150 to 350 yd, a few seconds each; then the
                air pass: a P-51 tows a target sleeve low across the range (F50_AIR), engage the sleeve; then the range calls her under
                fire: down and buttoned up. Scored on the boards knocked down, the hits on the sleeve, the time to button up, the rounds.
     wallfire   (station 5, at the periscope) Wall fire: she moves up on the range's wall line at a walking pace while the bow gunner
                hoses the three panels of the far wall in bursts. Scored on the panels covered and the rounds.
   The boards are the range's own target model (RNG). */
const D4_YD = [400, 800, 600, 1200, 1000];
/* the .50 drill's air pass: a tow plane (the P-51's airframe) drags a cloth target sleeve across the range, low. Real figures: the sleeve
   (the A-6 type) about 6 m long and 1 m across, towed 450 m behind on its cable at about 150 mph (67 m/s); here 45 m up, 250 m down range,
   crossing 1,400 m in about 21 s. The game mode (half as hard): the sleeve's silhouette doubled in area (sides x 1.41) and the pass slower */
const F50_AIR = { len: 6, dia: 1, cable: 450, v: 67, alt: 45, d: -250, u0: -700, u1: 700, full: 10 /* hits for full marks */ };
/* the air pass's pieces (made on the first pass, kept): the tow plane, the sleeve, the cable */
var F50 = null;
function f50Make() {
  if (F50) return F50;
  const pl = model.clone(true) /* the P-51's airframe (its own page draws it hidden: this copy is the tow plane) */;
  pl.traverse((o) => (o.visible = true));
  const g = new THREE.Group();
  g.add(pl);
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xe8e2d0, side: 2 }));
  sl.rotation.z = Math.PI / 2;
  const sg = new THREE.Group();
  sg.add(sl);
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x222222 }));
  ln.frustumCulled = false;
  F50 = { g, sg, sl, ln };
  return F50;
}
function f50Show(on) {
  const A = f50Make();
  for (const o of [A.g, A.sg, A.ln]) on ? scene.add(o) : scene.remove(o);
}
DRILLS.push(
  {
    id: 'firecmd',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 1,
    title: 'Fire commands',
    what: 'Five boards, 400 to 1,200 yd, one at a time: give the fire command on each (G twice: the gunner) and correct the gunner until it is down.',
    start(D) {
      RNG.start(D, -20, 6, 'AP');
      Object.assign(D, { i: -1, hits: 0, ct: [], wait: 1.5 });
      D.next = () => {
        if (D.B) (RNG.drop(D.B), (D.B = null), (G75.boards = []));
        gunCease();
        if (++D.i >= D4_YD.length) {
          const t = D.ct.length ? D.ct.reduce((a, b) => a + b, 0) / D.ct.length : 40;
          return drillEnd(D, (D.hits / 5) * 50 + drillMark(t, 6, 25, 30) + drillMark(shotsOf(D), 6, 16, 20), ['Boards down ' + D.hits + ' of 5', 'Time to the command (average) ' + t.toFixed(1) + ' s', 'Rounds ' + shotsOf(D)]);
        }
        const yd = D4_YD[D.i],
          u = [-30, 40, -60, 20, -20][D.i];
        D.B = RNG.mesh(RNG.board(u, -yd * 0.9144, 'fc' + D.i));
        G75.boards = [D.B];
        Object.assign(D, { t0: D.t, given: false });
        drillSay('RANGE', 'TARGET UP - ' + (u < -20 ? 'LEFT' : u > 20 ? 'RIGHT' : 'CENTRE') + ', ' + yWords(yd));
      };
      D.imp = (s, hit) => {
        if (hit.board === D.B && D.wait <= 0) (D.hits++, drillSay('RANGE', 'TARGET DOWN'), (D.wait = 2));
      };
    },
    step(D, dt) {
      if (D.wait > 0) return void ((D.wait -= dt) <= 0 && D.next());
      if (!D.given && FCMD.on && FCMD.T && FCMD.T.distanceTo(D.B.c) < 8) (D.given = true), D.ct.push(D.t - D.t0);
      if (D.t - D.t0 > 45) (drillSay('RANGE', 'TIME - TARGET DOWN'), (D.wait = 1.5));
    },
    stop: (D) => (gunCease(), RNG.stop(D)),
    box: (D) => '<b>Board ' + Math.min(5, D.i + 1) + ' of 5</b> &middot; down ' + D.hits + ' &middot; rounds ' + shotsOf(D) + '<br><span style="color:#9aa">Look at it, G twice: the gunner\'s fire commands; UP / DOWN / LEFT / RIGHT TWO to correct</span>',
  },
  {
    id: 'orders',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 1,
    title: 'Driving orders',
    what: 'Bring her to the board 300 yd down range and stop beside it, by your orders to the driver (G) or a route on the map board (1 three times).',
    start(D) {
      RNG.start(D, -20, 6);
      D.B = RNG.mesh(RNG.board(60, -275, 'goal'));
      D.hits0 = DRV.hits || 0;
      drillSay('RANGE', 'MOVE TO THE BOARD DOWN RANGE, RIGHT, AND HALT BESIDE IT');
    },
    step(D) {
      const d = Math.hypot(pos.x - D.B.c.x, pos.z - D.B.c.z),
        hits = (DRV.hits || 0) - D.hits0;
      D.d = d;
      if (d < 25 && Math.abs(DRV.v) < 0.4 && D.t > 5) drillEnd(D, drillMark(D.t, 70, 220, 60) + drillMark(hits, 0, 3, 20) + drillMark(d, 8, 25, 20), ['Time ' + D.t.toFixed(0) + ' s', 'Collisions ' + hits, 'Halted ' + d.toFixed(0) + ' m from the board']);
      else if (D.t > 300) drillEnd(D, 0, ['Not there in five minutes']);
    },
    stop: (D) => (cmdStop(), RNG.stop(D)),
    box: (D) => '<b>To the board: ' + (D.d || 0).toFixed(0) + ' m</b> &middot; ' + (D.t || 0).toFixed(0) + ' s<br><span style="color:#9aa">G: the driver\'s orders &middot; 1 three times: the map board</span>',
  },
  {
    id: 'fifty',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 3 /* the loader head out: the .50 is out of the commander's reach */,
    title: 'The .50',
    what: 'The loader head out at the .50 (it starts you there): knock down four boards at 150 to 350 yd with the .50 (F held, where you look); engage the sleeve a P-51 tows low across the range; then, fired on, get down to the breech (3).',
    start(D) {
      RNG.start(D, -20, 6);
      mgReset();
      if (STATION.stn === 3 && STATION.sub !== 1) STATION.take(3) /* up into his hatch, at the .50 */;
      Object.assign(D, { i: -1, down: 0, n: 0, wait: 1.5, fired: null });
      D.next = () => {
        if (D.B) (RNG.drop(D.B), (D.B = null), (G75.boards = []));
        if (++D.i === 4) {
          /* the air pass: the sleeve as a board that moves (its silhouette, side on to the tank), the tow plane 450 m ahead of it */
          const A = F50_AIR,
            gm = FM.on ? 1 : 1.41;
          D.S = RNG.board(A.u0, A.d, 'sleeve');
          Object.assign(D.S, { w: A.len * gm, h: A.dia * gm });
          G75.boards = [D.S];
          f50Show(true);
          Object.assign(D, { air: 0, sh: 0, t0: D.t });
          return drillSay('RANGE', 'AIRCRAFT LEFT, TOWING THE SLEEVE - ENGAGE THE SLEEVE ONLY');
        }
        if (D.i >= 5) return ((D.fired = D.t), drillSay('RANGE', 'YOU ARE UNDER FIRE - BUTTON UP'));
        const yd = [150, 250, 200, 350][D.i];
        D.B = RNG.mesh(RNG.board([-25, 15, -5, 30][D.i], -yd * 0.9144, 'f50' + D.i));
        G75.boards = [D.B];
        Object.assign(D, { t0: D.t, n: 0 });
        drillSay('RANGE', 'TARGET UP, ' + yWords(yd));
      };
      D.imp = (s, hit) => {
        if (D.S && hit.board === D.S && s.id === 'm2') return void D.sh++;
        if (hit.board !== D.B || s.id !== 'm2' || D.wait > 0) return;
        if (++D.n >= 4) (D.down++, drillSay('RANGE', 'TARGET DOWN'), (D.wait = 1.5));
      };
    },
    step(D, dt) {
      const out = STATION.stn === 3 && STATION.sub === 1 /* head out at the .50 */;
      if (D.fired != null) {
        if (!out) {
          const bt = D.t - D.fired,
            used = MG.N.m2 - MG.n.m2;
          drillEnd(D, (D.down / 4) * 45 + drillMark(-D.sh, -F50_AIR.full, 0, 20) + drillMark(bt, 2, 8, 25) + drillMark(used, 100, 350, 10), ['Boards down ' + D.down + ' of 4', 'Hits on the sleeve ' + D.sh, 'Buttoned up in ' + bt.toFixed(1) + ' s', '.50 rounds ' + used]);
        } else if (D.t - D.fired > 20) drillEnd(D, (D.down / 4) * 45 + drillMark(-D.sh, -F50_AIR.full, 0, 20), ['Boards down ' + D.down + ' of 4', 'Hits on the sleeve ' + D.sh, 'Never buttoned up']);
        return;
      }
      if (D.S) {
        /* the air pass: the sleeve along its line, the plane its cable's length ahead, the cable between */
        const A = F50_AIR,
          F = RNG.F(),
          v = A.v * (FM.on ? 1 : 0.75);
        D.air += dt;
        const u = A.u0 + v * D.air,
          [x, z] = F.w(u, A.d),
          [px, pz] = F.w(u + A.cable, A.d),
          y = WORLD.hm(x, z) + A.alt,
          P = f50Make();
        D.S.c.set(x, y, z);
        P.sg.position.set(x, y, z);
        P.sg.rotation.y = F.ryS + Math.PI / 2;
        P.sl.scale.set(1, A.len, 1);
        P.g.position.set(px, y + 1.5, pz);
        P.g.rotation.set(0, Math.atan2(-(px - x), -(pz - z)), 0);
        const pa = P.ln.geometry.attributes.position;
        pa.setXYZ(0, x, y, z), pa.setXYZ(1, px, y + 1.5, pz), (pa.needsUpdate = true);
        if (u > A.u1) {
          f50Show(false);
          drillSay('RANGE', 'CEASE FIRE - ' + D.sh + (D.sh === 1 ? ' HIT' : ' HITS') + ' ON THE SLEEVE');
          D.S = null;
          G75.boards = [];
          D.wait = 2;
        }
        return;
      }
      if (D.wait > 0) return void ((D.wait -= dt) <= 0 && D.next());
      if (!out) return void drillAbort('DRILL BROKEN OFF - THE .50 IS FIRED HEAD OUT');
      if (D.t - D.t0 > 15) (drillSay('RANGE', 'TIME - TARGET DOWN'), (D.wait = 1));
    },
    stop: (D) => (F50 && f50Show(false), RNG.stop(D)),
    box: (D) =>
      (D.fired != null ? '<b style="color:#ffd27a">UNDER FIRE - DOWN TO THE BREECH (3)</b>' : D.S ? '<b>The sleeve</b> &middot; hits ' + D.sh : '<b>Board ' + Math.min(4, D.i + 1) + ' of 4</b> &middot; down ' + D.down + ' &middot; hits on it ' + D.n) +
      '<br><span style="color:#9aa">F held: the .50, where you look</span>',
  },
  {
    id: 'wallfire',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 5,
    title: 'Wall fire',
    what: 'At the periscope (5 twice): she moves up on the far wall at a walking pace; hose its three panels in bursts with the bow gun (F held).',
    start(D) {
      RNG.start(D, -20, 6);
      mgReset();
      D.own = [-32, -20, -8].map((u, k) => RNG.mesh(RNG.board(u, -124, 'w' + k)));
      G75.boards = D.own.slice();
      D.n = [0, 0, 0];
      D.c0 = G75.coax.n;
      D.imp = (s, hit) => {
        const k = D.own.indexOf(hit.board);
        if (k >= 0 && s.id === 'bow') D.n[k]++;
      };
      cmdGo(CMD_SPD[0]);
      drillSay('RANGE', 'THE WALL, ONE HUNDRED AND THIRTY YARDS - HOSE IT AS SHE MOVES UP');
    },
    step(D) {
      if (D.t > 30) {
        cmdStop();
        const cov = D.n.filter((n) => n >= 5).length,
          used = D.c0 - G75.coax.n;
        drillEnd(D, (cov / 3) * 75 + drillMark(used, 150, 350, 25), ['Panels covered ' + cov + ' of 3 (hits ' + D.n.join(', ') + ')', 'Bow gun rounds ' + used]);
      }
    },
    stop: (D) => (cmdStop(), RNG.stop(D)),
    box: (D) => '<b>Hits: ' + D.n.join(' &middot; ') + '</b> &middot; ' + Math.max(0, 30 - D.t).toFixed(0) + ' s<br><span style="color:#9aa">5 twice: the periscope &middot; F held: the bow gun</span>',
  },
);
