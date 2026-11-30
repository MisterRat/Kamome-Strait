/* TRAINING DRILLS: THE COMMANDER AND THE BOW GUNNER (PLAN_M4A3_Sherman_Tank 11; T4), on Buckner Range, in the shared drill framework
   (T at the station: the list). The commander's drills are run from his orders box (G: the driver's orders, the gunner's fire
   commands), the AI crew doing the rest.
     firecmd    (station 1) Fire commands: five boards come up one at a time, 400 to 1,200 yd; look at each (the cross), give the fire
                command, correct the gunner until it is down. Scored on the hits, the time to give each command, the rounds.
     orders     (station 1) Driving orders: bring her to the board 300 yd down range and stop beside it, by orders to the AI driver
                (or a route laid on the map board). Scored on the time, the collisions, how near she stops.
     fifty      (station 1, head out) The .50: four boards at 150 to 350 yd, a few seconds each; then the range calls her under fire:
                down and buttoned up (1 again). Scored on the boards knocked down, the time to button up, the rounds.
     wallfire   (station 5, at the periscope) Wall fire: she moves up on the range's wall line at a walking pace while the bow gunner
                hoses the three panels of the far wall in bursts. Scored on the panels covered and the rounds.
   The boards are the range's own target model (RNG). */
const D4_YD = [400, 800, 600, 1200, 1000];
DRILLS.push(
  {
    id: 'firecmd',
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
    stn: 1,
    title: 'The .50',
    what: 'Head out: knock down four boards at 150 to 350 yd with the .50 (F held, where you look); then, fired on, get down and button up (1 again).',
    start(D) {
      RNG.start(D, -20, 6);
      mgReset();
      Object.assign(D, { i: -1, down: 0, n: 0, wait: 1.5, fired: null });
      D.next = () => {
        if (D.B) (RNG.drop(D.B), (D.B = null), (G75.boards = []));
        if (++D.i >= 4) return ((D.fired = D.t), drillSay('RANGE', 'YOU ARE UNDER FIRE - BUTTON UP'));
        const yd = [150, 250, 200, 350][D.i];
        D.B = RNG.mesh(RNG.board([-25, 15, -5, 30][D.i], -yd * 0.9144, 'f50' + D.i));
        G75.boards = [D.B];
        Object.assign(D, { t0: D.t, n: 0 });
        drillSay('RANGE', 'TARGET UP, ' + yWords(yd));
      };
      D.imp = (s, hit) => {
        if (hit.board !== D.B || s.id !== 'm2' || D.wait > 0) return;
        if (++D.n >= 4) (D.down++, drillSay('RANGE', 'TARGET DOWN'), (D.wait = 1.5));
      };
    },
    step(D, dt) {
      if (D.fired != null) {
        if (STATION.sub === 1) {
          const bt = D.t - D.fired,
            used = MG.N.m2 - MG.n.m2;
          drillEnd(D, (D.down / 4) * 60 + drillMark(bt, 2, 8, 25) + drillMark(used, 60, 250, 15), ['Boards down ' + D.down + ' of 4', 'Buttoned up in ' + bt.toFixed(1) + ' s', '.50 rounds ' + used]);
        } else if (D.t - D.fired > 20) drillEnd(D, (D.down / 4) * 60, ['Boards down ' + D.down + ' of 4', 'Never buttoned up']);
        return;
      }
      if (D.wait > 0) return void ((D.wait -= dt) <= 0 && D.next());
      if (STATION.sub !== 0) return void drillAbort('DRILL BROKEN OFF - THE .50 IS FIRED HEAD OUT');
      if (D.t - D.t0 > 15) (drillSay('RANGE', 'TIME - TARGET DOWN'), (D.wait = 1));
    },
    stop: (D) => RNG.stop(D),
    box: (D) => (D.fired != null ? '<b style="color:#ffd27a">UNDER FIRE - BUTTON UP (1)</b>' : '<b>Board ' + Math.min(4, D.i + 1) + ' of 4</b> &middot; down ' + D.down + ' &middot; hits on it ' + D.n) + '<br><span style="color:#9aa">F held: the .50, where you look</span>',
  },
  {
    id: 'wallfire',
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
