/* =====================================================================================================================
   THE LANDING PARTY (PLAN_Roncador_SS-301 10.2; Current Doctrine III.7: special missions): at night, six raiders and a coxswain in an
   LCR(S) put ashore on the enemy's beach west of Port Ugaki, and taken off again. The doctrine: close the beach surfaced, as near as the
   water allows (she stops within 1,500 yards, in 5 fathoms or more), stop, launch (four minutes to inflate the boat on the casing and
   embark), and lie off: dived or well out, for the party's time ashore. The party ashore 20 minutes (the time in the operation order),
   then a light flashes from the beach: she must be back within 1,500 yards, surfaced and stopped, to take them off. Lying surfaced
   inside 2,500 yards of the shore she may be seen (the beach patrol, a searchlight): then the patrol boat comes out.
   The bridge (station 1): Space launches the boat (and, the light seen, waves it out to her). Graded on putting them ashore, taking
   them off, the time she showed close inshore, and detection.
   ===================================================================================================================== */
const SLP = { beach: null, boat: null, st: 'none', t: 0, seenT: 0, seen: false, shore: 0, launchT: 0 };
SUB_MIS.push(['landing', 'Landing party: raiders ashore by night', 'Night. Six raiders and their coxswain in a rubber boat (LCR(S)) to be put ashore on the enemy\'s beach west of Port Ugaki and taken off again. Close the beach surfaced, stop within 1,500 yards, launch from the bridge (station 1, Space); lie off while they are ashore; come back when their light flashes from the beach and take them off.', 1]);
function slpReset() {
  if (SLP.boat) scene.remove(SLP.boat);
  Object.assign(SLP, { beach: null, boat: null, st: 'none', t: 0, seenT: 0, seen: false, shore: 0, launchT: 0 });
}
function slpMission() {
  const U = smineUgaki();
  smineField();
  if (WX.time !== 'night') (SUBM.wx0 = WX.time), (WX.time = 'night'), WX.apply();
  /* the beach: 4.5 km west of the entrance, where the sea meets the land */
  let d = 3000;
  while (d > -1500 && OCEAN.depthAt(...U.w(-4500, d - 50)) > 1) d -= 50;
  SLP.beach = U.w(-4500, d);
  SLP.out = U.w(-4500, d + 1300) /* her spot: 1,400 yd off */;
  const [x, z] = U.w(-4500, d + 9000);
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = -Math.atan2(-U.S.x, U.S.z);
  q.setFromAxisAngle(SUB.YAX, SUB.hdg);
  Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 4, u: 10 * SUBP.KN, crs: subHdgDeg(), vents: false, bowOut: false });
  SLP.st = 'closing';
  SLP.boat = new THREE.Mesh(new GX.Acc().add(MODELS.get('us-lcrs')).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  SLP.boat.visible = false;
  scene.add(SLP.boat);
  smPatrol(Math.max(2600, d + 2200)) /* the patrol boat off the harbour */;
  const r = Math.hypot(SLP.beach[0] - x, SLP.beach[1] - z);
  subSay('OPERATION ORDER: LAND THE PARTY ON THE BEACH BEARING ' + pad3(brgOf(SLP.beach[0] - x, SLP.beach[1] - z)) + ', ' + Math.round(r / 0.9144 / 100) * 100 + ' YARDS. STOP WITHIN 1,500 YARDS OF IT, IN 5 FATHOMS OR MORE. RECOVERY 20 MINUTES AFTER THEY LAND, ON THEIR LIGHT.', 'CAPTAIN');
}
const slpRange = () => Math.hypot(SLP.beach[0] - pos.x, SLP.beach[1] - pos.z);
/* Space on the bridge */
function slpKey() {
  const r = slpRange(),
    kn = Math.abs(SUBP.u) / SUBP.KN,
    surf = SUBP.state === 'surf' && SUBP.d < 1;
  if (SLP.st === 'closing') {
    if (!surf) return note('SURFACE FIRST: THE BOAT IS INFLATED ON THE CASING');
    if (r > 1500 * 0.9144) return note('TOO FAR OUT: CLOSE TO WITHIN 1,500 YARDS (NOW ' + Math.round(r / 0.9144) + ')');
    if (OCEAN.depthAt(pos.x, pos.z) < 9.1) return note('TOO SHALLOW HERE: 5 FATHOMS OR MORE UNDER HER');
    if (kn > 1) return note('STOP HER FIRST (UNDER A KNOT)');
    SLP.st = 'launch';
    SLP.launchT = 240;
    return subSay('BOAT PARTY ON DECK: INFLATE THE LCR AND EMBARK. FOUR MINUTES', 'BRIDGE');
  }
  if (SLP.st === 'signal') return note('LIE HERE, STOPPED: THE BOAT IS COMING OUT TO YOU');
  note('NOTHING TO DO WITH THE BOAT JUST NOW');
}
function slpTick(dt) {
  if (SUBM.id !== 'landing' || SUBM.done) return;
  smPatrolStep();
  const r = slpRange(),
    kn = Math.abs(SUBP.u) / SUBP.KN,
    surf = SUBP.state === 'surf' && SUBP.d < 1,
    B = SLP.boat;
  /* close inshore and showing: the beach patrol may see her */
  if (surf && r < 2500 * 0.9144) {
    SLP.shore += dt;
    if (!SLP.seen && Math.random() < dt * (FM.on ? 1 : 0.5) * 0.0011 * (SLP.shore > 600 ? 3 : 1)) {
      SLP.seen = true;
      subSay('A SEARCHLIGHT FROM THE SHORE! IT IS SWEEPING TOWARD US. THEY HAVE SEEN SOMETHING', 'LOOKOUT');
      subAswAlarm(pos.x, pos.z, 'THE PATROL BOAT IS COMING OUT');
    }
  }
  const sea = (p) => OCEAN.h(p[0], p[1], OCEAN.U.uTime.value) + 0.02;
  const moveB = (to, sp) => {
    const dx = to[0] - B.position.x,
      dz = to[1] - B.position.z,
      d = Math.hypot(dx, dz);
    if (d < sp * dt) return true;
    B.position.x += (dx / d) * sp * dt;
    B.position.z += (dz / d) * sp * dt;
    B.position.y = sea([B.position.x, B.position.z]);
    B.rotation.y = Math.atan2(-dz, dx);
    return false;
  };
  if (SLP.st === 'launch') {
    if (!surf || kn > 1.5) return (SLP.st = 'closing'), subSay('LAUNCH BROKEN OFF: SHE HAS MOVED. STOP HER AGAIN', 'BRIDGE');
    if ((SLP.launchT -= dt) <= 0) {
      SLP.st = 'in';
      B.visible = true;
      B.position.set(pos.x, OCEAN.Y, pos.z);
      subSay('THE BOAT IS AWAY. THEY ARE PADDLING FOR THE BEACH', 'BRIDGE');
    }
  } else if (SLP.st === 'in') {
    if (moveB(SLP.beach, 0.8 /* a knot and a half */)) {
      SLP.st = 'ashore';
      SLP.t = 0;
      B.visible = false;
      subSay('THE PARTY IS ASHORE. RECOVERY IN 20 MINUTES, ON THEIR LIGHT. LIE OFF', 'BRIDGE');
      subLog('The landing party is ashore west of Port Ugaki.');
    }
  } else if (SLP.st === 'ashore') {
    if ((SLP.t += dt) > 1200) {
      SLP.st = 'signal';
      SLP.t = 0;
      subSay('A LIGHT FROM THE BEACH: DASH DOT DASH. THE PARTY IS READY TO COME OFF', 'LOOKOUT');
    }
  } else if (SLP.st === 'signal') {
    SLP.t += dt;
    /* they come out when she is back, surfaced and stopped within 1,500 yards */
    if (surf && kn < 1 && r < 1500 * 0.9144) {
      if (!B.visible) (B.visible = true), B.position.set(SLP.beach[0], OCEAN.Y, SLP.beach[1]), subSay('THE BOAT IS COMING OUT TO US', 'LOOKOUT');
      if (moveB([pos.x, pos.z], 0.8)) {
        B.visible = false;
        SLP.st = 'aboard';
        subSay('THE PARTY IS ABOARD, ALL SEVEN. DEFLATE AND STOW THE BOAT. CLEAR THE AREA', 'BRIDGE');
        subLog('Landing party recovered.');
      }
    } else if (SLP.t > 2400) {
      SUBM.done = true;
      subDebrief('The landing party', 15, ['The party was ashore and she was not there to take them off: they were left behind', 'Close inshore and surfaced ' + Math.round(SLP.shore / 60) + ' minutes in all']);
    }
  } else if (SLP.st === 'aboard' && r > 9000) {
    SUBM.done = true;
    subDebrief('The landing party', 50 + drillMark(SLP.shore, 900, 2400, 30) + (SLP.seen ? 0 : 20), [
      'Put ashore and taken off: all seven back aboard',
      'Close inshore and surfaced ' + Math.round(SLP.shore / 60) + ' minutes in all',
      SLP.seen ? 'She was seen from the shore: the enemy knows a party was landed' : 'She was not seen',
    ]);
  }
}
