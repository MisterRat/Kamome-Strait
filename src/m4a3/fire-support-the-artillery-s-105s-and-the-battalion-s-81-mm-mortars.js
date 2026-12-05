/* FIRE SUPPORT: THE ARTILLERY'S 105s AND THE BATTALION'S 81 MM MORTARS (T9), on the commander's radio page beside naval gunfire
   (the campaign piece's NGF). RADIO - ARTILLERY ON WHAT I LOOK AT and RADIO - MORTARS ON WHAT I LOOK AT: the mission is fired as it
   was: a wait while the call goes through the fire direction centre, then adjusting rounds from one piece, each nearer (the observer
   bracketing), then fire for effect from the battery or the platoon, scattered about the point. A round knocks out what it lands
   near (FSP.S.*.kill) and takes men within its burst (FSP.S.*.cas: a chance, falling to nothing at the edge), friend or foe; within
   the danger-close distance of the tank the battery warns, and her own deck can be struck (as a mortar bomb, tdHit). One mission of
   each at a time.
   The real figures (Hardcore; the user's rule 2026-12-03: Hardcore is always realistic, the game half as hard):
     art   a 105 mm M2A1 battery (the division's light artillery, 4 guns), HE M1 (2.18 kg of TNT): range 11,160 m; the call to the
           first round about 3 minutes through the battalion's liaison; two adjusting rounds about 40 s apart, the first some 150 m
           off, halved each time; fire for effect 3 volleys of 4 (12 rounds) in about 30 s, about 25 m round the point; the burst's
           casualty radius about 15 m; danger close inside 600 m
     mort  the tank battalion's mortar platoon (3 x 81 mm M1 on half-tracks, TO&E 17-25), HE M43A1 light: range 2,960 m from
           where they stand (about 800 m behind her: so 2 km ahead of her at most); the call to the first round about 90 s; two
           adjusting rounds about 25 s apart, the first some 80 m off; fire for effect 3 mortars x 4 (12 rounds) in about 20 s,
           about 20 m round the point; casualty radius about 10 m; danger close inside 300 m
   The game (half as hard, for the player's side as for the enemy's): the waits halved (figs, the game's own values). */
var FSP = {
  S: {
    art: figs({ who: 'REDLEG', what: 'ARTILLERY', delay: [180, '=', 90], adj: 2, gapA: [40, '=', 20], err0: 150, ffe: 12, gapF: 2.5, sd: 25, kill: 8, cas: 15, close: 600, range: 11160, size: 9 }),
    mort: figs({ who: 'MORTARS', what: 'MORTARS', delay: [90, '=', 45], adj: 2, gapA: [25, '=', 12], err0: 80, ffe: 12, gapF: 1.7, sd: 20, kill: 5, cas: 10, close: 300, range: 2000, size: 6 }),
  },
  on: { art: null, mort: null },
};
function fspCall(k, p) {
  const S = FSP.S[k];
  if (FSP.on[k]) return iphSay(S.who, 'SIX-FOUR, WAIT - STILL FIRING YOUR LAST MISSION. OUT', true);
  const d = pos.distanceTo(p);
  if (d > S.range) return iphSay(S.who, 'SIX-FOUR, THAT IS OUT OF OUR RANGE. OUT', true);
  const close = d < S.close;
  FSP.on[k] = { p: p.clone(), t: -S.delay, n: 0, err: S.err0, next: 0 };
  iphSay('COMMANDER', S.who + ', THIS IS TANK SIX-FOUR: FIRE MISSION, TARGET MARKED, ' + Math.round(d) + ' METRES FROM ME' + (close ? ', DANGER CLOSE' : '') + ', ADJUST FIRE, OVER', true);
  iphSay(S.who, 'SIX-FOUR, FIRE MISSION' + (close ? ', DANGER CLOSE' : '') + ', SHOT IN ' + (S.delay >= 120 ? Math.round(S.delay / 60) + ' MINUTES' : Math.round(S.delay) + ' SECONDS') + '. OUT', true);
}
/* one round lands: what it strikes, the men it takes, her deck if near */
function fspBurst(S, x, z) {
  const P = new THREE.Vector3(x, BA.GH(x, z) + 0.5, z);
  explode(P.clone(), S.size);
  fxAdd(P.clone(), 0x4a3e30, S.size * 0.4, S.size * 1.4, 3, 1.2, false);
  for (const t of T) if (!t.dead && t.c && t.side === 'jp' && t.type !== 'cave' && t.c.distanceTo(P) < S.kill) damage(t, 3);
  for (const s of INF.sq) for (const m of infAlive(s)) {
    const d = m.m.position.distanceTo(P);
    if (d < S.cas && Math.random() < 0.7 * (1 - d / S.cas)) infFell(m);
  }
  if (typeof EN5 !== 'undefined') for (const e of EN5.men) if (!e.t.dead && e.st !== 'done' && e.g.position.distanceTo(P) < S.cas * 0.6) infFell({ hunter: e, m: e.g });
  if (pos.distanceTo(P) < 4) tdHit(P.clone().setY(pos.y + 2.5), new THREE.Vector3(0, -1, 0), 'mortar', 0);
}
function fspStep(dt) {
  for (const k of ['art', 'mort']) {
    const F = FSP.on[k],
      S = FSP.S[k];
    if (!F || (F.t += dt) < F.next) continue;
    if (F.n < S.adj) {
      /* an adjusting round: one piece, the error halving as the observer brackets */
      const a = Math.random() * Math.PI * 2;
      fspBurst(S, F.p.x + Math.cos(a) * F.err, F.p.z + Math.sin(a) * F.err);
      iphSay(S.who, F.n === 0 ? 'SIX-FOUR, SHOT, OVER' : 'SIX-FOUR, SHOT, ADJUSTED, OVER', true);
      F.err /= 2;
      F.next += S.gapA;
      if (F.n + 1 === S.adj) iphSay('COMMANDER', S.who + ', SIX-FOUR: ON THE TARGET, FIRE FOR EFFECT, OVER', true);
    } else {
      /* fire for effect: the rounds scattered (a normal spread) about the point */
      const g = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.41 * S.sd;
      fspBurst(S, F.p.x + g(), F.p.z + g());
      F.next += S.gapF;
    }
    if (++F.n >= S.adj + S.ffe) (FSP.on[k] = null), iphSay(S.who, 'SIX-FOUR, ROUNDS COMPLETE. OUT', true);
  }
}
function fspReset() {
  if (FSP) FSP.on.art = FSP.on.mort = null;
}
for (const k of ['art', 'mort'])
  CMD_ORD.push([
    'RADIO - ' + (k === 'art' ? 'ARTILLERY' : 'MORTARS') + ' ON WHAT I LOOK AT',
    () => {
      if (TDMG.radio) return note('THE RADIO IS OUT');
      const t = gunTarget();
      if (!t) return note('NO TARGET IN SIGHT - LOOK AT IT (THE CROSS)');
      fspCall(k, t.p);
      CMD.last = 'RADIO - ' + FSP.S[k].what;
    },
  ]);
/* the training drills on the Missions menu, after the missions (this is the last piece: every drill and mission is in by now); each starts
   free play at Camp Buckner and puts her at the drill's station (the T key that opened a station's list is now the turret to the front) */
for (const d of DRILLS) TMIS_LIST.push(['drill:' + d.id, 'Drill (' + ['', 'commander', 'gunner', 'loader', 'driver', 'bow gunner'][d.stn] + '): ' + d.title, d.what, d.stn]);
