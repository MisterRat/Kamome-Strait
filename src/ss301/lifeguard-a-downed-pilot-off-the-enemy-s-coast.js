/* =====================================================================================================================
   LIFEGUARD (PLAN_Roncador_SS-301 10.2; Current Doctrine III.9, War Instructions 534-541): on station off the enemy's coast while a
   P-51 strike goes in on Port Ugaki. A pilot ditches: his flight leader's report gives where he went in (a fighter pilot's estimate:
   off by 300 m in game mode, 900 m in Hardcore). The doctrine: surface and go for him at about 15 knots (slower in whitecaps), search
   (the raft and its green dye marker are seen from her bridge at about 2,500 m by day, 1,500 in Hardcore; from a periscope at 1,000),
   the raft drifting with the wind (about 4% of its speed); check who he is before you close; come up slowly, the raft on her lee
   side, and stop: a three-man party on deck with a life ring on a heaving line takes him off (40 s alongside, 60 in Hardcore, she
   within 25 m of him and under 2 knots). Too fast close aboard and she swamps the raft or runs him down. The enemy has seen the
   splash too: a Betty comes about 12 minutes after he goes in.
   Graded on the time from his ditching to his coming aboard, the pick-up, and her damage.
   ===================================================================================================================== */
const SLG = { raft: null, p: null, drift: null, rep: null, seen: false, who: false, party: 0, swamp: 0, aboard: null, t0: 0 };
SUB_MIS.push(['lifeguard', 'Lifeguard off Port Ugaki', 'By day, on station off the enemy\'s coast while a P-51 strike goes in on Port Ugaki. When a pilot ditches, his flight leader reports where: surface, run in at 15 knots, find the raft (its green dye), come up slowly and stop alongside: the deck party takes him off with a life ring on a line. Rescue him before the enemy does.', 1]);
function slgReset() {
  if (SLG.raft) scene.remove(SLG.raft);
  if (SLG.dye) scene.remove(SLG.dye);
  Object.assign(SLG, { raft: null, dye: null, p: null, drift: null, rep: null, seen: false, who: false, party: 0, swamp: 0, aboard: null, t0: 0, ditchT: null });
}
function slgMission() {
  const U = smineUgaki(),
    [x, z] = U.w(-1500, 12000);
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = -Math.atan2(U.A.x, -U.A.z);
  q.setFromAxisAngle(SUB.YAX, SUB.hdg);
  Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 2, u: 4 * SUBP.KN, crs: subHdgDeg(), vents: false, bowOut: false });
  smineField();
  SLG.ditchT = 240 + Math.random() * 240;
  subSay('ON LIFEGUARD STATION OFF PORT UGAKI. THE STRIKE IS GOING IN. GUARD THE VOICE CIRCUIT', 'RADIO');
}
function slgDitch() {
  const U = smineUgaki(),
    [x, z] = U.w(-3000 + Math.random() * 3000, 3500 + Math.random() * 3500);
  SLG.p = new THREE.Vector3(x, OCEAN.Y, z);
  const wa = Math.random() * Math.PI * 2;
  SLG.drift = new THREE.Vector3(Math.cos(wa) * 0.25, 0, Math.sin(wa) * 0.25) /* 4% of a 12-knot wind */;
  SLG.raft = new THREE.Mesh(new GX.Acc().add(MODELS.get('us-raft')).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(SLG.raft);
  /* the dye marker: a green slick spreading round him */
  SLG.dye = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x3fd18a, transparent: true, opacity: 0.38, depthWrite: false }));
  SLG.dye.rotation.x = -Math.PI / 2;
  scene.add(SLG.dye);
  const err = FM.on ? 900 : 300,
    rx = x + gss() * err,
    rz = z + gss() * err;
  SLG.rep = [rx, rz];
  SLG.t0 = SUBM.t;
  const r = Math.hypot(rx - pos.x, rz - pos.z);
  subSay('VOICE: "MAYDAY, MAYDAY. ROVER TWO IS IN THE WATER. HE IS IN HIS RAFT, BEARING ' + pad3(brgOf(rx - pos.x, rz - pos.z)) + ' FROM YOU, ABOUT ' + (r / 1852).toFixed(1) + ' MILES. WE ARE CAPPING HIM."', 'RADIO');
  subRadio('ROVER TWO DOWN, BEARING ' + pad3(brgOf(rx - pos.x, rz - pos.z)) + ' ' + (r / 1852).toFixed(1) + ' MILES FROM YOU.');
  SUBM.planeT = 720 /* the enemy saw the splash: a Betty in about twelve minutes */;
}
function slgTick(dt) {
  if (SUBM.done) return;
  if (!SLG.p) {
    if (SUBM.t > SLG.ditchT) slgDitch();
    return;
  }
  /* the raft drifts and bobs */
  if (!SLG.aboard) SLG.p.addScaledVector(SLG.drift, dt);
  const sea = OCEAN.h(SLG.p.x, SLG.p.z, OCEAN.U.uTime.value);
  SLG.raft.position.set(SLG.p.x, sea + 0.05, SLG.p.z);
  SLG.raft.visible = !SLG.aboard;
  const dyeR = Math.min(30, 6 + (SUBM.t - SLG.t0) * 0.05);
  SLG.dye.scale.set(dyeR, dyeR, 1);
  SLG.dye.position.set(SLG.p.x, OCEAN.Y + 0.15, SLG.p.z);
  const dx = SLG.p.x - pos.x,
    dz = SLG.p.z - pos.z,
    r = Math.hypot(dx, dz),
    surf = SUBP.state === 'surf' && SUBP.d < 1,
    kn = Math.abs(SUBP.u) / SUBP.KN,
    see = surf ? (FM.on ? 1500 : 2500) : SCOPE.up > 0.9 ? 1000 : 0;
  if (!SLG.seen && r < see) (SLG.seen = true), subSay('RAFT IN SIGHT! GREEN DYE BEARING ' + pad3(brgOf(dx, dz)) + ', ' + Math.round(r / 0.9144) + ' YARDS', 'LOOKOUT');
  if (SLG.seen && !SLG.who && r < 300) (SLG.who = true), subSay('THE MAN IN THE RAFT IS WAVING. AN AMERICAN FLYER: HE IS ONE OF OURS', 'BRIDGE');
  if (SLG.aboard) return;
  /* alongside: her beam to him */
  const f = subFwd(new THREE.Vector3()),
    along = Math.abs(dx * f.x + dz * f.z),
    across = Math.abs(dx * -f.z + dz * f.x);
  if (along < 40 && across < 25) {
    if (kn > 4 || (across < 6 && kn > 2)) {
      /* swamped: the raft pushed off, the man in the water: the party has to start again */
      if ((SLG.swT = (SLG.swT || 0) - dt) <= 0) {
        SLG.swT = 20;
        SLG.swamp++;
        SLG.party = 0;
        SLG.p.addScaledVector(new THREE.Vector3(dx, 0, dz).normalize(), 25);
        subSay(across < 6 ? 'TOO FAST! WE NEARLY RAN HIM DOWN! HE IS IN THE WATER!' : 'TOO FAST: OUR BOW WAVE HAS SWAMPED THE RAFT! SLOW DOWN!', 'BRIDGE');
      }
    } else if (surf && kn < 2) {
      if (!SLG.party) subSay('LIFE RING AND HEAVING LINE: THE DECK PARTY IS GOING OUT', 'BRIDGE');
      SLG.party += dt;
      if (SLG.party > (FM.on ? 60 : 40)) {
        SLG.aboard = SUBM.t;
        subSay('WE HAVE HIM! THE PILOT IS ABOARD: COLD, WET AND GRINNING. CLEAR THE DECK', 'BRIDGE');
        if (typeof subLog === 'function') subLog('Picked up the downed P-51 pilot off Port Ugaki.');
        const t = SUBM.t - SLG.t0;
        subDebrief('Lifeguard', drillMark(t, FM.on ? 900 : 1200, FM.on ? 2700 : 3600, 60) + (SLG.swamp ? Math.max(0, 20 - SLG.swamp * 10) : 20) + (SUBP.dmg < 0.2 ? 20 : 0), [
          'From the ditching to his coming aboard: ' + Math.round(t / 60) + ' minutes',
          SLG.swamp ? 'The raft was swamped ' + SLG.swamp + ' time(s): too fast alongside' : 'A clean pick-up: slow and stopped alongside',
          'Hull damage ' + Math.round(SUBP.dmg * 100) + '%',
        ]);
        SUBM.done = true;
      }
    }
  } else SLG.party = 0;
  /* too long: the enemy picks him up */
  if (SUBM.t - SLG.t0 > 5400) {
    SUBM.done = true;
    subDebrief('Lifeguard', 0, ['An enemy patrol boat came out and took him prisoner: an hour and a half was too long']);
  }
}
