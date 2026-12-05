/* TRAINING DRILLS: THE TANK AND THE INFANTRY (PLAN_M4A3_Sherman_Tank 7.2, 11; T6), on Buckner Range, at the commander's station.
     squad      Tank and squad: one squad, one tank, one field. The squad leads across the field toward the range's practice cave; its
                fire port pins them; their leader calls the tank on the phone; the commander's fire command on THE INFANTRY'S TARGET
                (G twice) frees them. Two tank-hunters wait in the scrub for a tank that runs ahead. Scored on the squad's losses, the
                time, the cave knocked out, and the time the tank was alone.
     blowtorch  Blowtorch and Corkscrew (Huber, pp. 71-73): the tank holds the practice cave's fire port (coax and HE: keep it quiet)
                while the squad works round into its dead angle and onto the bank above; once there twenty seconds, the charges go down
                the air shaft: the cave is sealed. Scored on the time and the squad's losses. */
DRILLS.push(
  {
    id: 'squad',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 1,
    title: 'Tank and squad',
    what: 'One squad leads across the field to the practice cave; when its fire port pins them their leader phones you: give the fire command on THE INFANTRY\'S TARGET (G twice). Stay with them.',
    start(D) {
      RNG.start(D, -20, 6, 'HE');
      infClear();
      en5Clear();
      TDMG.practice = true;
      const F = RNG.F(),
        at = (u, d) => F.w(u, d),
        [cx, cz] = at(-20, -330);
      D.c = en5Cave(cx, cz, Math.atan2(-(pos.x - cx), -(pos.z - cz)));
      const [sx, sz] = at(-20, -15),
        [gx, gz] = at(-20, -300);
      D.s = infSquad('us', sx, sz, [[gx, gz]], 12, TANK.hdg);
      [at(-60, -150), at(30, -190)].forEach(([x, z]) => en5Man(x, z));
      D.g = [gx, gz];
      drillSay('RANGE', 'THE SQUAD LEADS - FOLLOW THEM UP AND FIRE WHERE THEY CALL');
    },
    step(D) {
      const live = infAlive(D.s).length,
        there = Math.hypot(D.s.x - D.g[0], D.s.z - D.g[1]) < 8;
      if (there || !live || D.t > 400) drillEnd(D, (live / 12) * 45 + (D.c.t.dead ? 25 : 0) + drillMark(D.t, 150, 400, 15) + drillMark(INF.aloneT, 5, 60, 15), ['The squad ' + live + ' of 12', D.c.t.dead ? 'The cave knocked out' : 'The cave still firing', 'Time ' + Math.round(D.t) + ' s', 'The tank alone ' + Math.round(INF.aloneT) + ' s']);
    },
    stop: (D) => (infClear(), en5Clear(), (TDMG.practice = false), gunCease(), cmdStop(), RNG.stop(D)),
    box: (D) => '<b>Squad ' + infAlive(D.s).length + ' of 12</b>' + (D.s.pin ? ' &middot; <span style="color:#ffd27a">PINNED</span>' : '') + ' &middot; alone ' + Math.round(INF.aloneT) + ' s<br><span style="color:#9aa">G: the driver &middot; G twice: THE INFANTRY\'S TARGET</span>',
  },
  {
    id: 'blowtorch',
    sim: 'm4a3' /* the tank's (the Kamome page holds the PCE's drills too) */,
    stn: 1,
    title: 'Blowtorch and Corkscrew',
    what: 'Hold the practice cave\'s fire port quiet (fire commands, coax and HE) while the squad works round into its dead angle and onto the bank above, to seal it.',
    start(D) {
      RNG.start(D, -20, 6, 'HE');
      infClear();
      en5Clear();
      TDMG.practice = true;
      const F = RNG.F(),
        [cx, cz] = F.w(-20, -230);
      D.c = en5Cave(cx, cz, Math.atan2(-(pos.x - cx), -(pos.z - cz)));
      D.c.t.hp = D.c.t.hp0 = 1e9 /* it is sealed, not shot out */;
      const [sx, sz] = F.w(-90, -20),
        [ax, az] = F.w(-90, -200) /* out of the port's line, to its flank */,
        [bx, bz] = F.w(-30, -238) /* onto the bank above it */;
      D.s = infSquad('us', sx, sz, [
        [ax, az],
        [bx, bz],
      ], 12, TANK.hdg);
      D.top = [bx, bz];
      D.held = 0;
      drillSay('RANGE', 'BLOWTORCH AND CORKSCREW - HOLD THE PORT WHILE THE SQUAD WORKS ROUND');
    },
    step(D, dt) {
      const live = infAlive(D.s).length,
        on = Math.hypot(D.s.x - D.top[0], D.s.z - D.top[1]) < 8;
      if (on) D.held += dt;
      if (D.held > 20) {
        D.c.t.dead = true;
        fxAdd(D.c.port.clone(), 0x4a4038, 4, 14, 6, 1.5, false);
        drillEnd(D, (live / 12) * 60 + drillMark(D.t, 120, 360, 40), ['The cave sealed', 'The squad ' + live + ' of 12', 'Time ' + Math.round(D.t) + ' s']);
      } else if (!live || D.t > 480) drillEnd(D, 0, ['The cave was not sealed', 'The squad ' + live + ' of 12']);
    },
    stop: (D) => (infClear(), en5Clear(), (TDMG.practice = false), gunCease(), RNG.stop(D)),
    box: (D) => '<b>Squad ' + infAlive(D.s).length + ' of 12</b>' + (D.s.pin ? ' &middot; <span style="color:#ffd27a">PINNED</span>' : '') + (D.held ? ' &middot; on the bank ' + Math.round(D.held) + ' s' : '') + '<br><span style="color:#9aa">Keep the port quiet: G twice, the fire commands</span>',
  },
);
