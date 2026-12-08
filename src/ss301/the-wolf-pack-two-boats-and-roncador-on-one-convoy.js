/* =====================================================================================================================
   THE WOLF PACK (PLAN_Roncador_SS-301 10.2, War Instructions 905): a coordinated attack group of three, the senior captain the pack
   commander. By day a convoy of six marus with three escorts; Roncador and two other fleet boats (USS Bluefish and USS Rasher, the
   world's Balaos) lie ahead of it on its track, one on each flank. The pack commander (Bluefish) gives the order of attack: Bluefish
   first, Rasher second, Roncador third; each attack drags the escorts to that boat's datum and opens the screen for the next. The AI
   boats wait submerged until their turn (or until the convoy is on them), close to 2,500 m, fire four with a periscope estimate's
   errors, go deep and clear out. A convoy that has turned away (each attack turns the merchants from the datum) is caught by an
   end-around: on the surface at 18 knots, out of sight, to 6 km ahead of it, then down to wait for it. Their torpedoes are the shared runner's (as the player's and I-58's); a ship they sink is theirs.
   The debrief: the pack's tonnage and her share, and the doctrine (attacking in her turn: after Rasher's attack; a boat that jumps the
   queue spoils the next boat's chances).
   ===================================================================================================================== */
const SWP = { boats: [], sunk: [], myT: null, order: 0 };
SUB_MIS.push(['wolf', 'Wolf pack: three boats on one convoy', 'By day. Six marus, three escorts. Roncador, Bluefish and Rasher lie ahead of the convoy. The pack commander orders the attacks in turn: Bluefish, then Rasher, then Roncador. Each attack draws the escorts: wait for your turn, then go in.', 2]);
function swpReset() {
  for (const b of SWP.boats) if (b.s) (scene.remove(b.s.m), SUBS.L.splice(SUBS.L.indexOf(b.s), 1));
  SWP.boats.length = 0;
  SWP.sunk.length = 0;
  SWP.myT = null;
  SWP.order = 0;
}
function swpMission() {
  const [x, z] = subOpenSea();
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = 0;
  q.setFromAxisAngle(SUB.YAX, 0);
  Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 4, u: 2 * SUBP.KN, crs: 0, trim: 0 });
  /* the convoy 11,000 yd off on the starboard bow, steering west-south-west across her bow */
  const r = 11000 * 0.9144,
    b = (35 * Math.PI) / 180,
    C = convoyMake(x + Math.sin(b) * r, z - Math.cos(b) * r, Math.PI * 1.05, 8 * SUBP.KN, 6, 3, 'A');
  SWP.C = C;
  /* the other two boats: ahead of the convoy on its track, 3 km either side of it */
  const g = C.guide.m.position,
    ax = Math.cos(C.yw),
    az = -Math.sin(C.yw);
  [['USS Bluefish', -2600, 9000, 600], ['USS Rasher', 2800, 13500, 1300]].forEach(([name, ac, al, tAtt], i) => {
    const s = SUBS.make('us-roncador', { side: 'us', name, d: 14 });
    s.p.set(g.x + ax * al - az * ac, 0, g.z + az * al + ax * ac) /* Rasher further along: the convoy reaches her after Bluefish's attack */;
    s.yw = Math.atan2(-az, ax) + Math.PI / 2 * Math.sign(ac) /* lying across the track */;
    s.dT = s.pd;
    SWP.boats.push({ s, name, st: 'wait', tAtt, fish: 4, i });
  });
  subSay('FROM THE PACK COMMANDER (BLUEFISH): CONVOY BEARING 035, SIX MARUS, THREE ESCORTS. ATTACK IN ORDER: BLUEFISH, RASHER, RONCADOR. RONCADOR ATTACKS AFTER RASHER\'S ATTACK.', 'RADIO');
  subRadio('PACK COMMANDER: ORDER OF ATTACK BLUEFISH, RASHER, RONCADOR.');
}
/* each step of the mission: the AI boats */
function swpTick(dt) {
  const C = SWP.C;
  if (!C || SUBM.done) return;
  const live = C.ships.filter((s) => s.t && !s.t.dead);
  for (const B of SWP.boats) {
    const s = B.s;
    if (!s || s.sunk) continue;
    let sp = 0.5,
      yw = s.yw;
    const near = live.map((m) => [m, Math.hypot(m.m.position.x - s.p.x, m.m.position.z - s.p.z)]).sort((a, b) => a[1] - b[1])[0];
    if (B.st === 'wait') {
      /* her turn (the order and the clock), or the convoy is on her */
      const turn = SWP.order >= B.i && SUBM.t > B.tAtt;
      if (near && ((turn && near[1] < 5000) || near[1] < 1800)) (B.st = 'attack'), (B.tgt = near[0]);
      else if (near && turn && near[1] > 6000) (B.st = 'end'), (s.dT = 0), subSay(B.name.toUpperCase() + ' IS MAKING AN END-AROUND ON THE SURFACE', 'RADIO');
    } else if (B.st === 'end') {
      /* the end-around: on the surface at 18 knots, out of sight, to a point 6 km ahead of the convoy; then down and wait */
      const m = near && near[0];
      if (!m) B.st = 'evade';
      else {
        const fx = Math.cos(m.c0),
          fz = -Math.sin(m.c0) /* her base course: the zigzag's legs swing about it */,
          px = m.m.position.x + fx * 6000,
          pz = m.m.position.z + fz * 6000,
          rx = s.p.x - m.m.position.x,
          rz = s.p.z - m.m.position.z,
          ahead = rx * fx + rz * fz,
          side = Math.abs(rx * -fz + rz * fx);
        sp = 9.3;
        yw = Math.atan2(-(pz - s.p.z), px - s.p.x);
        if (ahead > 4000 && side < 2500) (B.st = 'wait'), (s.dT = s.pd) /* ahead of it on its track: down, and wait for it */;
      }
    } else if (B.st === 'attack') {
      const m = B.tgt && B.tgt.t && !B.tgt.t.dead ? B.tgt : near && near[0];
      if (!m) B.st = 'evade';
      else {
        const dx = m.m.position.x - s.p.x,
          dz = m.m.position.z - s.p.z,
          r = Math.hypot(dx, dz);
        sp = 3.6 /* 7 knots */;
        /* toward where she will be (a submerged boat closes a convoy from ahead: it cannot catch one that has passed) */
        const lt = r / 6,
          lx = dx + Math.cos(m.yw) * m.v * lt,
          lz = dz - Math.sin(m.yw) * m.v * lt;
        yw = Math.atan2(-lz, lx);
        if (r > 7000) B.st = 'evade' /* the convoy has got away from her */;
        if (r < 2500) {
          /* a periscope solution, with a periscope estimate's errors: four on a spread */
          const vx = Math.cos(m.yw) * m.v * (1 + gss() * 0.15),
            vz = -Math.sin(m.yw) * m.v * (1 + gss() * 0.15),
            TS = 23.6;
          let t = r / TS;
          for (let k = 0; k < 4; k++) t = Math.hypot(dx + vx * t, dz + vz * t) / TS;
          const aim = Math.atan2(-(dz + vz * t), dx + vx * t) + gss() * 0.02;
          for (const off of [-0.03, -0.01, 0.01, 0.03])
            SITE.torps.fire(STUBE.RUN, s.p.x, s.p.z, aim + off, {
              spd: TS,
              run: 4100,
              foe: true,
              arm: 400,
              dud: 0.1,
              dmg: 160,
              onEnd: (tp, what, ship) => {
                if (what === 'hit' && ship && ship.dead && !ship.wpBy) ((ship.wpBy = B.name), SWP.sunk.push([B.name, ship]), subSay(B.name.toUpperCase() + ' HAS SUNK A SHIP: BREAKING-UP NOISES BEARING ' + pad3(brgOf(ship.c.x - pos.x, ship.c.z - pos.z)), 'SOUND'));
              },
            });
          B.st = 'evade';
          B.evT = 600;
          s.dT = 60;
          SWP.order = Math.max(SWP.order, B.i + 1);
          subAswAlarm(s.p.x, s.p.z, 'TORPEDOES ON THE CONVOY: ' + B.name.toUpperCase() + ' HAS ATTACKED. THE ESCORTS ARE GOING FOR HIM');
          if (B.i === 1) subSay('RASHER HAS ATTACKED. RONCADOR: YOUR TURN', 'RADIO');
        }
      }
    } else if (B.st === 'evade') {
      sp = 2.6;
      const esc = C.esc.filter((e) => e.t && !e.t.dead).sort((a, b) => Math.hypot(a.m.position.x - s.p.x, a.m.position.z - s.p.z) - Math.hypot(b.m.position.x - s.p.x, b.m.position.z - s.p.z))[0];
      if (esc) yw = Math.atan2(s.p.z - esc.m.position.z, -(s.p.x - esc.m.position.x)) /* away from the nearest escort */;
      if ((B.evT -= dt) <= 0) (scene.remove(s.m), SUBS.L.splice(SUBS.L.indexOf(s), 1), (B.s = null));
    }
    if (!B.s) continue;
    s.yw += Math.max(-0.04 * dt, Math.min(0.04 * dt, Math.atan2(Math.sin(yw - s.yw), Math.cos(yw - s.yw))));
    s.v.set(Math.cos(s.yw) * sp, 0, -Math.sin(s.yw) * sp);
    s.p.addScaledVector(s.v, dt);
  }
  /* her own first torpedo: when, in the order */
  if (SWP.myT === null && STUBE.fired > 0) SWP.myT = SWP.order;
  /* the end: the convoy gone (sunk, or 20 km past her), or two hours */
  const far = live.every((m) => Math.hypot(m.m.position.x - pos.x, m.m.position.z - pos.z) > 20000);
  if (!live.length || far || SUBM.t > 7200) {
    SUBM.done = true;
    const TN = (s) => TONS[(SHIPPING.L.find((q) => q.t === s) || {}).id] || 1000,
      mine = SUBB.sunk.reduce((a, s) => a + s[1], 0),
      theirs = SWP.sunk.reduce((a, [, s]) => a + TN(s), 0),
      merch = C.ships.filter((s) => s.t && s.t.dead).length,
      turn = SWP.myT === null ? 0 : SWP.myT >= 2 ? 1 : 0.4;
    subDebrief('The wolf pack', Math.min(100, (mine / 16000) * 55 + turn * 30 + (SUBP.dmg < 0.3 ? 15 : 0)), [
      'The pack sank ' + merch + ' of the 6 marus' + (C.esc.some((e) => e.t && e.t.dead) ? ' and ' + C.esc.filter((e) => e.t && e.t.dead).length + ' escort(s)' : '') + ', ' + (mine + theirs).toLocaleString() + ' tons; Roncador ' + SUBB.sunk.length + ' ship(s), ' + mine.toLocaleString() + ' tons',
      SWP.sunk.length ? SWP.sunk.map(([n, s]) => n + ' sank ' + ((SHIPPING.L.find((q) => q.t === s) || {}).kind === 'escort' ? 'an escort' : 'a maru')).join('; ') : 'The other boats sank nothing',
      SWP.myT === null ? 'Roncador never attacked' : SWP.myT >= 2 ? 'Roncador attacked in her turn, after Rasher: the escorts were busy with the others' : 'Roncador attacked out of turn (before Rasher): she spoiled the next boat\'s chances',
      'Hull damage ' + Math.round(SUBP.dmg * 100) + '%',
    ]);
  }
}
