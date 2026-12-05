/* TRAINING DRILLS: THE ENEMY ON THE RANGE (PLAN_M4A3_Sherman_Tank 11; T5). Practice rounds: a hit on her is counted, not felt
   (TDMG.practice).
     spotgun    (station 1) Spot the gun: a hidden 47 mm on the range opens fire on her from one of three places, 450 to 650 m off. Find
                its flash and dust, give the gunner the fire command on it, turn her front to it (the driver's orders), and knock it out.
                Scored on the time to the fire command on it, the hits she takes, and whether it is knocked out. */
const SPOT_AT = [
  [-170, -480],
  [150, -560],
  [-70, -650],
];
DRILLS.push({
  id: 'spotgun',
  sim: 'm4a3',
  stn: 1,
  title: 'Spot the gun',
  what: 'A hidden 47 mm opens fire on her from somewhere down range: find its flash, give the fire command on it (G twice), turn her front to it (G: the driver) and knock it out.',
  start(D) {
    RNG.start(D, -20, 6, 'HE');
    eatClear();
    TDMG.practice = true;
    D.h0 = TDMG.hits;
    const F = RNG.F(),
      [u, d] = SPOT_AT[Math.floor(Math.random() * SPOT_AT.length)],
      [x, z] = F.w(u, d);
    D.e = eatAdd(x, z, Math.atan2(-(pos.x - x), -(pos.z - z)));
    D.e.tt = -6 /* a few seconds' grace before it lays */;
    D.spot = null;
    drillSay('RANGE', 'STAND BY - AN ANTI-TANK GUN IS SOMEWHERE DOWN RANGE');
  },
  step(D) {
    const e = D.e,
      hits = TDMG.hits - D.h0;
    if (e.n && D.t0 == null) D.t0 = D.t;
    if (D.spot == null && D.t0 != null && FCMD.on && FCMD.T && FCMD.T.distanceTo(e.p) < 15) (D.spot = D.t - D.t0), drillSay('RANGE', 'ON IT');
    if (e.t.dead || D.t > 150) {
      const ko = e.t.dead,
        sp = D.spot == null ? 60 : D.spot;
      drillEnd(D, drillMark(sp, 5, 30, 40) + drillMark(hits, 0, 4, 30) + (ko ? 30 : 0), ['Time to the fire command on it ' + (D.spot == null ? '(never)' : sp.toFixed(1) + ' s'), 'Hits taken ' + hits, ko ? 'Knocked out' : 'Not knocked out']);
    }
  },
  stop: (D) => (gunCease(), cmdStop(), eatClear(), (TDMG.practice = false), RNG.stop(D)),
  box: (D) => '<b>Hits taken: ' + (TDMG.hits - D.h0) + '</b>' + (D.spot != null ? ' &middot; on it in ' + D.spot.toFixed(1) + ' s' : '') + '<br><span style="color:#9aa">Watch for the flash and the dust &middot; G twice: the fire command on it &middot; G: the driver</span>',
});
/*   fireport   (station 2) Fire port: a practice cave in a bank 350 yd down range, its fire port firing on her. Keep it suppressed with the
                coax and HE for a minute while the squad would be closing in (the port's gunners duck while rounds strike near it), and
                put an HE round through it. Scored on the share of the minute it was kept quiet, the hits on the port, and whether it
                is knocked out. */
DRILLS.push({
  id: 'fireport',
  sim: 'm4a3',
  stn: 2,
  title: 'Fire port',
  what: 'A practice cave 350 yd down range: keep its fire port quiet for a minute with the coax and HE (the squad closing in), and put HE through it.',
  start(D) {
    RNG.start(D, -20, 6, 'HE');
    en5Clear();
    TDMG.practice = true;
    const F = RNG.F(),
      [x, z] = F.w(-20, -320);
    D.c = en5Cave(x, z, Math.atan2(-(pos.x - x), -(pos.z - z)));
    D.quiet = 0;
    drillSay('RANGE', 'THE CAVE, THREE HUNDRED FIFTY - KEEP THAT PORT QUIET FOR A MINUTE');
  },
  step(D, dt) {
    if (D.t > 3 && (D.c.sup > 0 || D.c.t.dead)) D.quiet += dt;
    if (D.t > 63) {
      const share = D.quiet / 60;
      drillEnd(D, share * 60 + Math.min(10, D.c.hits) + (D.c.t.dead ? 30 : 0), ['Kept quiet ' + Math.round(share * 100) + '% of the minute', 'Rounds and bursts on the port ' + D.c.hits, D.c.t.dead ? 'Knocked out' : 'Not knocked out']);
    }
  },
  stop: (D) => (en5Clear(), (TDMG.practice = false), RNG.stop(D)),
  box: (D) => '<b>Quiet: ' + Math.round((D.quiet / 60) * 100) + '%</b> &middot; ' + Math.max(0, 63 - D.t).toFixed(0) + ' s &middot; on the port ' + D.c.hits + (D.c.t.dead ? ' &middot; KNOCKED OUT' : '') + '<br><span style="color:#9aa">Right button: the coax &middot; Space: HE</span>',
});
