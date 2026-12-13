/* the submarine's role: how Roncador plugs into the shared frame loop (the role contract is in the SIMS piece). Registered right after
   SIMS: every hook only looks up the boat's code when it is called. R0 (the groundwork, PLAN_Roncador_SS-301 12): she lies alongside
   the tender USS Sperry in the lagoon of Submarine Base Lockwood; the chase and orbit cameras look at her, the first-person eye is the
   Officer of the Deck on her bridge. She does not move yet: handling comes in R1.
   Her exterior is the shared one: a SUBS boat (MODELS us-roncador, its distant form, the wake and the periscope's feather), the same
   boat the PCE hunts in its exercises. The model's frame: bow +x, the waterline at y = 0, starboard +z. */
const SUB = {
  s: null /* her SUBS boat: s.p her middle at the waterline, s.yw her heading (bow along (cos yw, 0, -sin yw)), s.d her depth */,
  hdg: 0 /* her heading as the shared vehicle's yaw (0 = bow north, -z) */,
  YAX: new THREE.Vector3(0, 1, 0),
  FT: 0.3048,
  /* the Officer of the Deck on the bridge: forward on the raised bridge (18.3 ft over the waterline, 178-200 ft from her stern on the
     booklet's profile), his eyes about 1.6 m over its deck; x from her middle (311.67 ft overall) */
  EYE: new THREE.Vector3((197 - 311.67 / 2) * 0.3048, 18.3 * 0.3048 + 1.6, 0),
  /* a point or direction in her model's frame into the world's (her mesh's turn, with the sea's motion) */
  toW: (v, dir) => {
    const m = SUB.s.m;
    m.updateMatrixWorld(true);
    return dir ? v.transformDirection(m.matrixWorld) : m.localToWorld(v);
  },
};
/* her berth: outboard of the tender USS Sperry in Lockwood's lagoon, on her lagoon side (the far sites' navsub: the tender 650 m off the
   yard along the shore, the world's nest of two fleet boats on her shoreward side, her LCM running to them), lying as the tender
   does, bow along the shore. The timber pier was the first thought, but the drawn shore slope runs out under its whole length: she
   would lie aground there. PLAN_Roncador_SS-301 4.3: a patrol starts and ends alongside the tender. */
function subBerth() {
  const F = FS.nav.find((f) => f.id === 'navsub'),
    [x, z] = F.w(10, 650 + 22.35 / 2 + 3.5 + 8.31 / 2) /* the tender's half-beam, the fenders and the camels between, her half-beam */;
  return { F, x, z, yw: F.ryA /* the tender's own heading (her model's bow, +x, along the shore) */ };
}
/* her bow's direction in the world (the shared vehicle's forward), from her heading alone */
const subFwd = (v) => v.set(-Math.sin(SUB.hdg), 0, -Math.cos(SUB.hdg));
function subBuild() {
  if (SUB.s) return;
  SUB.s = SUBS.make('us-roncador', { side: 'us', name: 'USS Roncador', d: 0, mo: { noGuns: true } });
  SUB.s.player = true /* the player's boat: not one of the world's */;
  /* her guns as moving mounts (the PCE's way: PCEM.mounts), children of her mesh: SUB.gm by gun ('5in25', '40s', '20') */
  SUB.gm = {};
  for (const g of PCEM.mounts(SUB.s.m, MODELS.info('us-roncador').mounts())) SUB.gm[g.id] = g;
}
/* each frame: her boat at pos with her heading, depth and trim (SUBS lays her in the sea: its pose runs on HOOKS.tick; s.ext: hers) */
function subPose() {
  const s = SUB.s;
  if (!s) return;
  s.ext = true;
  s.p.x = pos.x;
  s.p.z = pos.z;
  s.yw = SUB.hdg + Math.PI / 2 /* the vehicle's yaw (bow -z) into SUBS's (bow +x) */;
  s.d = s.dT = SUBP.d;
  s.pitch = SUBP.pitch;
  s.v.copy(vel);
  if (SUBIN.mesh()) SUBIN.mesh().visible = camMode == 1 && !!(STATION.view() && STATION.view().inside);
}
/* a station's key (not a drill's or a mission's taking it): Hardcore, he may have to walk there (HARDCORE: WALKING THE BOAT) */
const subStKey = (n) => ((SWALK.key = true), STATION.take(n), (SWALK.key = false));
/* the eye at a station's view: the model's point e, looking along the view's own yaw and pitch plus the player's head */
const subInside = () => camMode == 1 && !PHOTO.on && !ROAM.on && !orbitOn && !!(STATION.view() && STATION.view().inside);
SIMS.add({
  id: 'ss301',
  name: 'USS Roncador',
  label: 'USS Roncador',
  fileTag: 'SS-301',
  word: 'Boat',
  orbitDist: 70,
  orbitMin: 20,
  orbitLift: 4,
  docsTab: 'about',
  afloat: true,
  canStep: () => started && !SUBP.lost,
  step: (h) => {
    subInput(h);
    for (let k = 0; k < (SUBP.tc || 1); k++) subStep(h), attackStep(h), subAswStep(h), sndStep(h), subBaseStep(h), subGunStep(h), saaStep(h), smineStep(h), snetStep(h), airStep(h) /* time compression: her own systems run faster */;
  },
  pose: (dt) => (swalkStep(dt || 0), subPose(), subLost(), drillStep(dt || 0, camMode == 1 && started), sndTick(dt || 0), saaPose(dt || 0)),
  below: () => true /* the inside stations are below the waterline */,
  /* first person: the station's view (the bridge, the control room, maneuvering), looking with the head (+viewYaw turns right) */
  eye: (P, D) => {
    if (!SUB.s) return 65;
    const v = STATION.view() || STN_DEF;
    if (v.scope) viewPitch = Math.max(-0.15, Math.min(0.25, viewPitch)) /* the scope's head tilts a little */;
    const yw = (v.yaw || 0) - viewYaw,
      pt = (v.pitch || 0) + viewPitch,
      cp = Math.cos(pt);
    if (v.scope) scopeHead(P);
    else if (v.gm && SUB.gm && SUB.gm[v.gm]) subGunEye(v.gm, P) /* at a gun: the eye rides the mount */;
    else SUB.toW(P.set(v.e[0], v.e[1], v.e[2]));
    SUB.toW(D.set(cp * Math.cos(yw), Math.sin(pt), -cp * Math.sin(yw)), true);
    /* level the scope's line of sight against her trim: the training handles hold it on the horizon */
    if (v.scope) (D.y = Math.sin(pt)), D.normalize();
    return v.scope ? (SCOPE.hi ? 8 : 32) : v.fov || 65;
  },
  view: (dt, f) => {
    const want = !PHOTO.on && !ROAM.on && camMode == 1 && !orbitOn && f ? f : 65;
    if (cam.fov !== want) (cam.fov = want), cam.updateProjectionMatrix();
  },
  /* inside: only her insides are drawn (layer 1), as the PCE's sealed engine room */
  preRender: () => {
    const sealed = subInside();
    if (sealed) (hemi.layers.enable(1), sun.layers.enable(1));
    cam.layers.set(sealed ? 1 : 0);
  },
  stations: () => SUBIN.STN,
  stationTake: (n) => (orbReset(), n && (SWALK.to = null)),
  stationBlock: (n) => (n === 1 && subUnder() ? 'THE BRIDGE IS UNDER WATER' : SUBIN.STN[n] ? swalkBlock(n) : 'STATION ' + n + ' COMES IN A LATER PHASE'),
  hud: () => subHud(),
  hudLate: () => (subPanel(), scopeOverlay(), saaOverlay(), sringHud() /* the sight rings */, subHelpBox(), subTouch()),
  helpBody: () => ((SUBH.ctx = ''), subHelpBox()),
  hcKeys: ['dive', 'battery', 'walk', 'range', 'rings'] /* range and rings: the guns', as the PCE's (the sight rings piece) */,
  struck: (p) => !!SUB.s && SUBP.d < 6 && SUBS.capsule(SUB.s, p) <= 0 /* a torpedo runs shallow: deep she is under it */,
  /* an enemy torpedo (I-58's Type 95, a T-14's Type 91) has struck her: a fleet boat seldom lived through one */
  torpedoed: () => {
    SUBP.dmg = Math.min(1, SUBP.dmg + 0.7);
    DMGI.leak = Math.max(DMGI.leak, 900);
    SUBP.shake = 1.5;
    subSay('TORPEDO HIT AFT! FLOODING IN THE AFTER TORPEDO ROOM', 'DAMAGE CONTROL');
  },
  /* the chase camera: astern of her and above, level */
  chase: (dt, cp, cu, T) => {
    cp.lerp(subFwd(SC.chase).multiplyScalar(-75 * chaseZ).add(pos).setY(Math.max(pos.y, OCEAN.Y) + SUBP.d + 22 * chaseZ), 1 - Math.exp(-3 * dt));
    cu.set(0, 1, 0);
    subFwd(T).multiplyScalar(25).add(pos);
    T.y = pos.y + SUBP.d + 3 /* her waterline's place on the sea: the camera stays above the water when she is down */;
  },
  near: () => 0.1,
  spawn: () => {
    subBuild();
    const b = subBerth();
    SUB.hdg = b.yw - Math.PI / 2 /* SUBS's heading (bow +x) into the vehicle's (bow -z) */;
    pos.set(b.x, typeof coastSea === 'function' ? coastSea() : OCEAN.Y, b.z);
    q.setFromAxisAngle(SUB.YAX, SUB.hdg);
    vel.set(0, 0, 0);
    subReset();
    SUB.s.sinking = SUB.s.sunk = false;
    SUBIN.build(SUB.s.m);
    swalkReset();
    SUBB.moored = true /* her lines out to the tender */;
    SUB.s.m.userData.player = true /* her near form always (her own deck from the bridge) */;
  },
  ready: () => {
    camMode = 0;
    subPose();
    /* the chase camera starts at its spot astern of her (else it eases in from wherever it was) */
    subFwd(cp).multiplyScalar(-75).add(pos).setY(pos.y + 22) /* not fwd: the first reset runs before the shared axes exist */;
  },
  showSelf: (on) => {
    if (SUB.s) SUB.s.m.visible = on;
  },
  aimY: () => pos.y + SUBP.d + 5,
  bind: [
    /* id, doc word, keyboard codes, controller button (null = none). The boat's own controls arrive with each phase; the shared rows
       (camera, menus, map, sound, graphics, photo) work from the start */
    ['pitchUp', '', [], null],
    ['pitchDn', '', [], null],
    ['rollL', 'come left (the ordered course)', ['KeyA', 'ArrowLeft'], null],
    ['rollR', 'come right', ['KeyD', 'ArrowRight'], null],
    ['rudL', '', [], null],
    ['rudR', '', [], null],
    ['thrUp', 'one bell more ahead', ['KeyW', 'ArrowUp'], null],
    ['thrDn', 'one bell more astern', ['KeyS', 'ArrowDown'], null],
    ['flapDn', '', [], null],
    ['flapUp', '', [], null],
    ['gear', '', [], null],
    ['brake', '', [], null],
    ['guns', '', [], null],
    ['rocket', '', [], null],
    ['bomb', '', [], null],
    ['camera', 'chase / Officer of the Deck on the bridge', ['KeyC'], 3],
    ['clear', 'chase / roam camera', ['KeyY'], null],
    ['r3', 'centre the view', [], 11],
    ['restart', '', ['Enter'], 9],
    ['pause', 'pause menu', ['KeyP', 'Escape'], 8],
    ['manual', 'manual', ['KeyI'], 10],
    ['missions', '', [], null] /* no key: the missions and drills are the pause menu's tabs, as the tank's */,
    ['help', 'controls box', ['KeyH'], null],
    ['map', 'minimap', ['KeyO'], null],
    ['mapOut', 'zoom out', ['Minus', 'NumpadSubtract'], null],
    ['mapIn', 'zoom in', ['Equal', 'NumpadAdd'], null],
    ['guide', '', [], null],
    ['coach', 'shrink coach panel', ['KeyK'], null],
    ['quality', 'graphics: Auto / Low / Medium / High', ['KeyN'], null],
    ['mute', 'sound on / off', ['KeyU'], null],
    ['bail', '', [], null],
    ['trimDn', '', [], null],
    ['trimUp', '', [], null],
    ['trimRL', '', [], null],
    ['trimRR', '', [], null],
    ['trimAL', '', [], null],
    ['trimAR', '', [], null],
    ['trimC', '', [], null],
    ['photo', 'photo mode', ['F9'], null],
    ['dive', 'dive (the diving alarm)', ['KeyZ'], null],
    ['surface', 'surface', ['KeyX'], null],
    ['deeper', 'ordered depth 10 ft deeper', ['PageDown'], null],
    ['shallower', 'ordered depth 10 ft shallower', ['PageUp'], null],
    ['goDeep', 'take her deep (250 ft)', ['KeyG'], null],
    ['vents', 'the vents open / shut', ['KeyV'], null],
    ['split', 'engines: propulsion / battery charge', ['KeyB'], null],
    ['planes', 'the planes: take them / give them to the diving officer', ['KeyT'], null],
    ['sTrL', 'train the periscope left, held', ['KeyQ'], null],
    ['sTrR', 'train the periscope right, held', ['KeyE'], null],
    ['tcUp', 'time faster (x2 to x16)', ['Home'], null],
    ['rig', 'rig for depth charge and silent running', ['KeyM'], null],
    ['reply', 'answer the challenge (at the pass)', ['KeyJ'], null],
    ['targets', '', [], null] /* the shared drills' box names it; her drills come from the Training tab */,
    ['tcDn', 'time normal', ['End'], null],
    ['rise', 'planes to rise, held (diving station)', ['KeyR'], null],
    ['sink', 'planes to dive, held (diving station)', ['KeyF'], null],
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ['st' + n, ['', 'bridge', 'periscope', 'fire control', 'sound and radar', 'diving station', 'maneuvering', 'torpedo rooms', 'the guns', 'radio'][n], ['Digit' + n, 'Numpad' + n], null]),
  ],
  act: {
    camera: () => {
      if (ROAM.on) return roamExit();
      camMode ^= 1;
      if (camMode == 1) orbReset();
    },
    clear: () => (ROAM.on ? roamExit() : roamEnter()),
    thrUp: () => !swalkFeet() && subOnce('bu') && subBell(1) /* on foot (Hardcore): W / S walk */,
    thrDn: () => !swalkFeet() && subOnce('bd') && subBell(-1),
    dive: () => (subDive(), camMode == 1 && STATION.stn === 1 && subStKey(5)) /* the OOD goes below: Hardcore, down the hatch on foot */,
    surface: () => subSurface(),
    deeper: () => subOrdDepth((SUBP.dOrd || 60) + 10),
    shallower: () => subOrdDepth((SUBP.dOrd || 60) - 10),
    goDeep: () => subOrdDepth(250),
    vents: () => ((SUBP.vents = !SUBP.vents), subSay(SUBP.vents ? 'VENTS OPEN' : 'VENTS SHUT', 'DIVING OFFICER')),
    split: () => subSplit(),
    tcUp: () => subTC(1),
    rig: () => subRig(),
    reply: () => subChallengeReply(),
    tcDn: () => subTC(-1),
    planes: () => ((SUBP.manual = !SUBP.manual), subSay(SUBP.manual ? 'YOU HAVE THE PLANES (R RISE, F DIVE)' : 'THE DIVING OFFICER HAS THE PLANES', 'DIVING STATION')),
    ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ['st' + n, () => subStKey(n)])),
  },
  uiAct: {
    pause: () => pauseMenu(true),
    missions: () => toggleMenu(),
    coach: () => (coachMin = !coachMin),
    map: () => {
      UI.toggle('mm');
      mmT = 0;
    },
    mapOut: () => {
      mmZ = Math.max(0, Math.min(MMR.length - 1, mmZ + 1));
      mmT = 0;
    },
    mapIn: () => {
      mmZ = Math.max(0, Math.min(MMR.length - 1, mmZ - 1));
      mmT = 0;
    },
    photo: () => photoToggle(),
    mute: () => {
      SND.setOn(!SND.on);
      $$('sndOn').checked = SND.on;
      note('SOUND ' + (SND.on ? 'ON' : 'OFF'));
    },
    quality: () => {
      QL.mode = QMODES[(QMODES.indexOf(QL.mode) + 1) % QMODES.length];
      applyQuality();
      note('GRAPHICS: ' + QL.mode.toUpperCase());
    },
    bail: () => {},
    guide: () => {},
  },
  /* the on-screen boxes (the shared display options): the minimap and the controls box for now; the page's other boxes (the PCE's,
     the P-51's, the tank's) are not the boat's (sc 'none'). Her own readout comes with handling (R1) */
  uiItems: [
    { id: 'cmp', label: 'Compass strip', sel: '#cmp', g: 'Instruments', sc: 'none' },
    { id: 'mm', label: 'Minimap (O)', sel: '#mm', g: 'Instruments' },
    { id: 'help', label: 'Controls help (H)', sel: '#help', g: 'Instruments' },
    { id: 'hud', label: 'Boat readout', sel: '#hud', g: 'Instruments' },
    { id: 'hz', label: '', sel: '#hz', g: 'Instruments', sc: 'none' },
    { id: 'adf', label: '', sel: '#adf', g: 'Instruments', sc: 'none' },
    { id: 'coach', label: '', sel: '#coach', g: 'Instruments', sc: 'none' },
    { id: 'tq', label: '', sel: '#tq', g: 'Instruments', sc: 'none' },
    { id: 'ring5in25', label: 'The 5-inch gun', g: 'Sight rings' } /* the sight rings piece: one switch per in-game gun, as the PCE's */,
    { id: 'ring40s', label: '40 mm', g: 'Sight rings' },
    { id: 'ring20', label: '20 mm', g: 'Sight rings' },
    { id: 'obj', label: 'Objective marker (where to go next)', g: 'Aids' } /* the shared marker: her next place (the objective marker piece) */,
    { id: 'bandit', label: '', sel: '#bd,#bdt,#lead', g: 'Aids', sc: 'none' },
    { id: 'cross', label: '', sel: '#cross', g: 'Aids', sc: 'none' },
    { id: 'rkring', label: '', sel: '#rkip', g: 'Aids', sc: 'none' },
    { id: 'bmring', label: '', sel: '#ccip', g: 'Aids', sc: 'none' },
    { id: 'tThr', label: '', sel: '#tThr', g: 'Touch controls', sc: 'none' },
    { id: 'tCtx', label: '', sel: '#tCtx', g: 'Touch controls', sc: 'none' },
    { id: 'tStn', label: '', sel: '#tStn', g: 'Touch controls', sc: 'none' },
    { id: 'trud', label: '', sel: '#tRL,#tRR', g: 'Touch controls', sc: 'none' },
    { id: 'tweap', label: '', sel: '#tFire', g: 'Touch controls', sc: 'none' },
    { id: 'tbar', label: 'Top bar buttons (the pause button stays)', sel: '#tBar .tb:not(#tPause)', g: 'Touch controls', sc: 'mob' },
    { id: 'subTouch', label: 'Her touch buttons', sel: '#subTouch', g: 'Touch controls', sc: 'mob' },
  ],
  kbDoc: [],
  padDoc: [],
});
