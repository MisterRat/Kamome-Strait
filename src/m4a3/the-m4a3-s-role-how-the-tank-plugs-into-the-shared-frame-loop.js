/* the M4A3's role: how the tank plugs into the shared frame loop (the role contract is in the SIMS piece). Registered right after SIMS:
   every hook only looks up the tank's code when it is called. T0 (the groundwork): the tank stands in the first revetment of Camp
   Buckner's tank park, her platoon in the next ones; the chase and orbit cameras look at her, the first-person eye is the commander
   head out in his cupola. She does not move yet: driving comes in T2. */
const TANK = {
  mesh: null /* the player's tank: the hull and running gear, with the turret and in-game gun as children */,
  tur: null,
  gun: null,
  park: null /* the platoon's display copies in the next revetments (one baked geometry) */,
  hdg: 0 /* her heading: the yaw of q (0 = nose north, -z) */,
  trav: 0 /* the turret's traverse, radians (left positive) */,
  elev: 0 /* the in-game gun's elevation, radians */,
  YAX: new THREE.Vector3(0, 1, 0),
  /* the model's frame (nose +x, the MODELS convention) turned into the vehicle's (nose -z: the shared fwd, as every vehicle's pos / q
     / fwd / right / up): the mesh is q times this; points given in the model's frame go through toW() */
  MQ: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2),
  toW: (v) => v.applyQuaternion(TANK.MQ).applyQuaternion(q),
  EYE: new THREE.Vector3(-0.25, 3.33, 0.42) /* the current station's eye, the model's frame (nose +x, right +z); set by stationTake */,
  look: [0, 0] /* the station's own look: yaw (+ to the left), pitch */,
  peri: false /* looking through a periscope */,
  /* the crew's stations (the shared STATION): key n, its views; e the eye in the model's frame. The driver's large hatch is on the
     glacis at the hull's front left (the model: 1.2 m ahead of centre, 0.52 m left, the hull roof 1.89 m); his own periscope in the hatch
     is just ahead of it. The other stations come with their phases (gunner and loader T3, bow gunner T4) */
  STN: {
    1: [
      /* in the turret's frame (the cupola turns with it, and the .50 on its roof): the cupola at x -0.3, 0.42 right of the ring's centre */
      { name: 'COMMANDER - HEAD OUT', e: [-0.3, 1.44, 0.42], tur: true, out: true /* standing in the cupola, his eyes 0.4 m over its rim */ },
      { name: 'COMMANDER - BUTTONED UP: THE VISION CUPOLA', e: [-0.3, 0.89, 0.42], tur: true, blk: true /* down in the cupola, at its vision blocks */ },
      { name: 'COMMANDER - THE MAP BOARD', e: [-0.3, 0.61, 0.42], tur: true, pitch: -0.5, map: true /* the route laid on the chart (the commander's orders piece) */ },
    ],
    /* the gunner's sights (the sights piece): they look along the in-game gun */
    2: [
      { name: 'GUNNER - PERISCOPE M10C, 1X', sight: 'p1', fov: 42 },
      { name: 'GUNNER - PERISCOPE M10C, 6X', sight: 'p6', fov: 11.3 },
      { name: 'GUNNER - TELESCOPE M70F, 3X', sight: 't3', fov: 12.3 },
    ],
    /* the loader, standing on the basket left of the breech (the turret's frame: tur) */
    3: [
      { name: 'LOADER - AT THE BREECH', e: [-0.55, 0.5, -0.5], yaw: -0.75, pitch: -0.3, tur: true },
      /* up in his hatch (turret left), at the .50 on its pintle behind the cupola: in the field the loader often manned it */
      { name: 'LOADER - HEAD OUT: THE .50', e: [-0.3, 1.34, -0.3], tur: true, out: true },
    ],
    4: [
      { name: 'DRIVER - HEAD OUT', e: [1.2, 2.58, -0.52] /* his seat up, his head out of the hatch */ },
      { name: 'DRIVER - BUTTONED UP: M6 PERISCOPE', e: [1.1, 2.12, -0.4], peri: true /* the seat down, the hatch shut, his eyes at the periscope's window */ },
      { name: 'DRIVER - BUTTONED UP: CONTROLS AND INSTRUMENTS', e: [0.5, 1.47, -0.52], yaw: 0.22, pitch: -0.36, inside: true /* in his seat, looking down at the laterals and the instrument box (the driver's compartment) */ },
    ],
    /* the assistant driver (bow gunner), right of the driver: his hatch, and his periscope over the ball-mounted in-game gun */
    5: [
      { name: 'BOW GUNNER - HEAD OUT', e: [1.2, 2.58, 0.52] },
      { name: 'BOW GUNNER - BUTTONED UP: M6 PERISCOPE, THE BOW GUN', e: [1.1, 2.12, 0.4], peri: true },
    ],
  },
};
/* the camp's frame and the tank park's revetments (the far sites piece and the army sites: ten in a row, open toward +S) */
function tankPark() {
  const F = FS.army.find((f) => f.id === 'camp');
  return { F, at: (i) => F.w(-150 + i * 33, -70.6) /* the tank 0.6 m back from the revetment bay's centre */, yaw: F.ryS, y: F.H + 0.12 };
}
/* bake a list of parts into one mesh */
function tankMesh(P) {
  const a = new GX.Acc();
  a.add(P, new GX.M4());
  const m = new THREE.Mesh(a.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }));
  m.matrixAutoUpdate = true;
  return m;
}
function tankBuild() {
  if (TANK.mesh) return;
  const K = M4A3.K;
  TANK.mesh = tankMesh(GX.wx([...M4A3.hull(), ...M4A3.gear(-1), ...M4A3.gear(1)], 'ground'));
  TANK.tur = tankMesh(GX.wx(M4A3.turret({ no50: true }), 'ground', [K.TX, K.DECK, 0]) /* weathered as on the display copies: its place on the hull */);
  TANK.tur.position.set(K.TX, K.DECK, 0);
  /* the .50 on its own: it swings and tilts on the pintle's top to where it is aimed (the machine-guns piece, mg50Aim) */
  const F = M4A3.F50.P;
  TANK.f50 = tankMesh(GX.wx(M4A3.fifty(), 'ground', [K.TX + F[0], K.ROOF + F[1], F[2]]));
  TANK.f50.position.set(F[0], K.ROOF - K.DECK + F[1], F[2]);
  TANK.f50.rotation.order = 'YZX';
  TANK.tur.add(TANK.f50);
  TANK.gun = tankMesh(GX.wx(M4A3.gun(), 'ground', [K.TX + M4A3.G.gunX, K.FIRE, 0]));
  TANK.gun.position.set(M4A3.G.gunX, M4A3.G.gunY, 0);
  TANK.tur.add(TANK.gun);
  TANK.mesh.add(TANK.tur);
  scene.add(TANK.mesh);
  /* the platoon: four more tanks in revetments 2 to 5, their turrets at bearings of their own (one geometry, one draw call) */
  const pk = tankPark(),
    a = new GX.Acc(),
    whole = MODELS.get('us-m4a3');
  for (let i = 1; i <= 4; i++) {
    const [x, z] = pk.at(i);
    a.add(whole, GX.xf(x, pk.y, z, pk.yaw));
  }
  TANK.park = new THREE.Mesh(a.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }));
  TANK.park.matrixAutoUpdate = false;
  TANK.park.updateMatrix();
  scene.add(TANK.park);
}
/* the drive train, the tracks on the ground and the hull on its springs: the-drive-train-and-the-tracks.js (DRV, tankDrive, tankSettle) */
/* the tank's pose each frame: her mesh at pos with her heading; the turret and in-game gun at their angles */
function tankPose() {
  if (!TANK.mesh) return;
  TANK.mesh.position.copy(pos);
  TANK.mesh.quaternion.copy(q).multiply(TANK.MQ);
  TANK.tur.rotation.set(0, TANK.trav, 0);
  TANK.gun.rotation.set(0, 0, TANK.elev);
}
SIMS.add({
  id: 'm4a3',
  name: 'M4A3 Sherman',
  label: 'M4A3 Sherman',
  fileTag: 'M4A3',
  word: 'Tank',
  orbitDist: 14,
  orbitMin: 5,
  orbitLift: 1.6,
  docsTab: 'about',
  canStep: () => true,
  step: (h) => tankDrive(h),
  live: () => BA.update(pos),
  pose: (dt) => {
    tankPose();
    dcompPose(dt || 0);
    G75.coax.on = camMode == 1 && STATION.stn === 2 && (kb('coax') > 0 || G75.rmb);
    if (started && !paused) gunAI(dt || 0) /* the commander's fire commands, the AI gunner */;
    if (started && !paused) g75Step(dt || 0);
    ldrStep(dt || 0);
    drillStep(dt || 0, camMode == 1 && started && !RPL.on);
    if (started && !paused) cmdStep();
    if (started && !paused) mgStep(dt || 0), sarmStep(dt || 0);
    if (!paused) tankTouchStep(dt || 0) /* the touch lever, arrows and stick */;
    if (started && !paused) tdStep(dt || 0);
    if (started && !paused) eatStep(dt || 0) /* the enemy's anti-tank in-game guns */;
    if (started && !paused) en5Step(dt || 0) /* mines, tank-hunters, mortars, caves */;
    if (started && !paused) etkStep(dt || 0) /* the enemy's tanks */;
    if (started && !paused) pltStep(dt || 0) /* the platoon's other four Shermans */;
    if (started && !paused) infStep(dt || 0) /* the infantry, both sides */;
    if (started && LAND && !LAND.built) islBuild() /* the island's villages, tombs, ditch and bridge, once */;
    if (started && !paused) tmisStep(dt || 0) /* the mission's goals */;
    if (started && !paused) ngfStep(dt || 0) /* naval gunfire */, fspStep(dt || 0) /* the artillery and the mortars */;
    if (!paused) iphStep(dt || 0);
    if (!paused) fxStep(dt || 0) /* the shared effects grow, fade and go: the tank never called it, so every flash and puff of smoke stayed */;
  },
  /* at the gunner's sights the mouse lays the in-game gun (the sights piece): a click captures the pointer, then the left button fires the 75
     and the right one, held, the coax */
  mouseDown: (e) => {
    if (!gsightOn()) return false;
    e.preventDefault();
    if (document.pointerLockElement !== cv) return cv.requestPointerLock(), true;
    if (e.button === 0) g75Fire();
    else if (e.button === 2) G75.rmb = true;
    orbDrag = false;
    return true;
  },
  mouseUp: () => (G75.rmb = false),
  mouseMove: (e) => gsightMouse(e),
  drillKeyLast: (code) => (ldrHere() && code === 'Space' ? (ldrSpace(), true) : false),
  /* the training drills (the shared framework): picked from the Missions menu; their keys before the bindings (not T: the turret) */
  keyStation: (e) => cmdMapKey(e) || (e.code !== 'KeyT' /* T is the turret to the front: the drills are picked from the Missions menu */ && started && !paused && camMode == 1 && drillStns().includes(STATION.stn) && drillKey(e.code, e.repeat) ? (e.preventDefault(), true) : false),
  drillKeyFirst: (code, rep) => cmdKey(code, rep),
  drillSplit: (stn) => stn === 1 /* the commander: his orders on the left, a drill on the right */,
  drillSay: (who, txt) => iphSay(who, txt) /* the instructor on the interphone strip */,
  drillWho: () => 'COMMANDER',
  drillHC: () => ['gearbox', 'start', 'roll', 'sights', 'load', 'tracks'].some((k) => FM.use(k)),
  drillTitle: (stn) => (stn === 1 ? 'COMMANDER' : stn === 2 ? 'GUNNER' : stn === 3 ? 'LOADER' : stn === 5 ? 'BOW GUNNER' : 'DRIVER'),
  /* first person: the station's eye (TANK.EYE), turned by its own look and the head. Through the driver's M6 periscope the head turns the
     periscope (it rotates in the hatch) and tilts it a little for near or far; the field is narrow (the window mask: tankHudLate) */
  eye: (P, D) => {
    const sv = camMode == 1 ? STATION.view() : null;
    if (sv && sv.sight) return gsightEye(sv, P), g75Dir(D), sv.fov;
    if (sv && sv.tur) {
      /* in the turret: its frame turns with it */
      TANK.mesh.updateMatrixWorld(true);
      TANK.tur.localToWorld(P.set(sv.e[0], sv.e[1], sv.e[2]));
      const yw = TANK.look[0] - viewYaw /* the shared look turns right for +viewYaw (as the PCE's and the P-51's); the station's own look is + to the left */,
        pt = viewPitch + TANK.look[1],
        cp = Math.cos(pt);
      D.set(cp * Math.cos(yw), Math.sin(pt), -cp * Math.sin(yw)).applyQuaternion(TANK.tur.getWorldQuaternion(new THREE.Quaternion()));
      return 75;
    }
    const e = TANK.EYE;
    TANK.toW(P.set(e.x, e.y, e.z)).add(pos);
    if (TANK.peri) viewPitch = Math.max(-0.2, Math.min(0.12, viewPitch));
    const yw = TANK.look[0] - viewYaw /* the shared look turns right for +viewYaw (as the PCE's and the P-51's); the station's own look is + to the left */,
      pt = viewPitch + TANK.look[1],
      cp = Math.cos(pt);
    TANK.toW(D.set(cp * Math.cos(yw), Math.sin(pt), -cp * Math.sin(yw)));
    return TANK.peri ? 30 : STATION.view() && STATION.view().inside ? 80 : 65;
  },
  /* the stations: the shared STATION with the tank's own list */
  stations: () => TANK.STN,
  stationTake: (n, st) => {
    if (st.e) TANK.EYE.set(st.e[0], st.e[1], st.e[2]) /* the sights have none: they look from the in-game gun (the sights piece) */;
    TANK.look[0] = st.yaw || 0;
    TANK.look[1] = st.pitch || 0;
    TANK.peri = !!st.peri;
    orbReset() /* out of the orbit view, as the camera key does going to first person */;
  },
  canBail: true,
  bail: () => (TDMG.bailT = IPH.t, tdBail()) /* the pause menu's Bail out: at once */,
  shake: () => (TDMG ? TDMG.shake : 0),
  hudLate: (dt) => (gsightHud(), ringHud() /* the sight rings */, objHud() /* the objective marker */, tankHudLate(), cmdHud(dt), tankHelpBox(), MOB && updTouchUI() /* the touch controls (the shared glue, then the tank's labels) */),
  /* the camera's field of view: in first person the station's (the eye's hint: a sight's, the periscope's, the compartment's), else 65 */
  view: (dt, f) => {
    const want = !PHOTO.on && !ROAM.on && camMode == 1 && !orbitOn && f ? f : 65;
    if (cam.fov !== want) (cam.fov = want), cam.updateProjectionMatrix();
  },
  /* the chase camera: behind her and above, level */
  chase: (dt, cp, cu, T) => {
    cp.lerp(TANK.toW(SC.chase.set(-15 * chaseZ, 7 * chaseZ, 0)).add(pos), 1 - Math.exp(-4 * dt));
    cu.set(0, 1, 0);
    T.copy(fwd).multiplyScalar(8).add(pos);
    T.y = pos.y + 1.8;
  },
  near: () => 0.08,
  spawn: () => {
    tankBuild();
    const pk = tankPark(),
      [x, z] = pk.at(0);
    TANK.hdg = pk.yaw - Math.PI / 2 /* the park's yaw is the model's (nose +x along the revetment's open end) */;
    pos.set(x, pk.y, z);
    dtReset();
    g75Reset();
    mgReset();
    sarmReset();
    gunReset();
    iphReset();
    tdReset();
    eatClear();
    en5Clear();
    etkClear();
    pltClear();
    recClear();
    tmisClear();
    infClear();
    ngfReset();
    fspReset();
    tankSettle();
    BA.update(pos, true) /* the ground round her, all at once */;
    TANK.trav = 0;
    TANK.elev = 0;
  },
  ready: () => {
    camMode = 0;
    tankPose();
    /* the chase camera starts at its spot behind her (else it eases in from wherever it was) */
    cp.copy(pos).add(TANK.toW(new V(-15, 7, 0)));
  },
  showSelf: (on) => {
    if (TANK.mesh) TANK.mesh.visible = on;
  },
  aimY: () => pos.y + 1.6,
  bind: [
    /* id, doc word, keyboard codes, controller button (null = none). The tank's own controls arrive with each phase; the shared rows
       (camera, menus, map, sound, graphics, photo) work from the start */
    ['pitchUp', '', [], null],
    ['pitchDn', '', [], null],
    ['rollL', 'turn left', ['KeyA', 'ArrowLeft'], null],
    ['rollR', 'turn right', ['KeyD', 'ArrowRight'], null],
    ['rudL', '', [], null],
    ['rudR', '', [], null],
    ['thrUp', 'forward', ['KeyW', 'ArrowUp'], null],
    ['thrDn', 'back', ['KeyS', 'ArrowDown'], null],
    ['flapDn', '', [], null],
    ['flapUp', '', [], null],
    ['gear', '', [], null],
    ['brake', '', [], null],
    ['guns', '', [], null],
    ['rocket', '', [], null],
    ['bomb', '', [], null],
    ['camera', 'chase / commander head out', ['KeyC'], 3],
    ['clear', 'chase / roam camera', ['KeyY'], null],
    ['r3', 'centre the turret', [], 11] /* the right stick's click (the controller's button 11): the turret to the front (TPX_ALL) */,
    ['restart', '', ['Enter'], 9],
    ['pause', 'pause menu', ['KeyP', 'Escape'], 8],
    ['manual', 'manual', ['KeyI'], 10],
    ['missions', '', [], null] /* no key: the missions and drills are the pause menu's Missions tab (the user's, 2026-12-05) */,
    ['help', 'controls box', ['KeyH'], null],
    ['map', 'minimap', ['KeyO'], null],
    ['mapOut', 'zoom out', ['Minus', 'NumpadSubtract'], null],
    ['mapIn', 'zoom in', ['Equal', 'NumpadAdd'], null],
    ['guide', '', [], null],
    ['coach', 'shrink coach panel', ['KeyK'], null],
    ['quality', 'graphics: Auto / Low / Medium / High', ['KeyN'], null],
    ['mute', 'sound on / off', ['KeyU'], null],
    ['bail', 'bail out (press twice)', ['KeyJ'], null],
    ['ext', 'the fire extinguishers', ['KeyX'], null],
    ['trimDn', '', [], null],
    ['trimUp', '', [], null],
    ['trimRL', '', [], null],
    ['trimRR', '', [], null],
    ['trimAL', '', [], null],
    ['trimAR', '', [], null],
    ['trimC', '', [], null],
    ['photo', 'photo mode', ['F9'], null],
    ['targets', 'centre the turret', ['KeyT'], null],
    ['st1', 'commander', ['Digit1', 'Numpad1'], null],
    ['st2', 'gunner', ['Digit2', 'Numpad2'], null],
    ['st3', 'loader', ['Digit3', 'Numpad3'], null],
    ['st4', 'driver (again: buttoned up)', ['Digit4', 'Numpad4'], null],
    ['st5', 'bow gunner', ['Digit5', 'Numpad5'], null],
    ['gearUp', 'gear up (Hardcore) / the next round to call', ['KeyE'], null],
    ['gearDn', 'gear down (Hardcore) / the round before', ['KeyQ'], null],
    ['fire', 'fire the main gun (gunner)', ['Space'], null],
    ['coax', 'the machine gun, held (gunner; the .50 head out, the bow gun)', ['KeyF'], null],
    ['stab', 'the stabilizer on / off (Hardcore)', ['KeyZ'], null],
    ['clutch', 'clutch, held (Hardcore)', ['ShiftLeft', 'ShiftRight'], null],
    ['parkBrake', 'parking brake', ['KeyB'], null],
    ['battery', 'battery switch (Hardcore)', ['KeyV'], null],
    ['starter', 'starter, held (Hardcore)', ['KeyR'], null],
  ],
  act: {
    camera: () => {
      if (ROAM.on) return roamExit();
      /* Hardcore: no outside view in a mission (the PCE's rule) */
      if (camMode == 1 && FM.use('outside') && TMIS && TMIS.on && TMIS.on !== 'free' && !TMIS.done) return note('HARDCORE: NO OUTSIDE VIEW IN A MISSION');
      camMode ^= 1;
      if (camMode == 1) orbReset();
    },
    clear: () => (ROAM.on ? roamExit() : roamEnter()),
    /* E / Q: the driver's gears; at the gunner's, commander's and loader's stations the round to call (the loader in Hardcore: the
       kind his hand goes to) */
    gearUp: () => (sarmOut() ? sarmPick(1) : STATION.stn === 4 || camMode != 1 ? dtGear(1) : STATION.stn === 3 && FM.use('load') ? ldrPick(1) : g75Call(1)),
    gearDn: () => (sarmOut() ? sarmPick(-1) : STATION.stn === 4 || camMode != 1 ? dtGear(-1) : STATION.stn === 3 && FM.use('load') ? ldrPick(-1) : g75Call(-1)),
    fire: () => camMode == 1 && STATION.stn === 2 && g75Fire(),
    stab: () => FM.on && ((G75.stab = !G75.stab), (G75.elW = G75.stab ? TANK.elev + DRV.pitch : TANK.elev), note(G75.stab ? 'STABILIZER ON' : 'STABILIZER OFF')),
    parkBrake: () => ((DRV.park = !DRV.park), note(DRV.park ? 'PARKING BRAKE SET' : 'PARKING BRAKE OFF')),
    battery: () => ((DRV.battery = !DRV.battery), note(DRV.battery ? 'BATTERY ON' : 'BATTERY OFF')),
    targets: () => g75Front(),
    st1: () => STATION.take(1),
    st2: () => STATION.take(2),
    st3: () => STATION.take(3),
    st4: () => STATION.take(4),
    st5: () => STATION.take(5),
  },
  uiAct: {
    pause: () => pauseMenu(true) /* P and Esc (the tank's role had lost it: neither key opened the menu) */,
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
    bail: () => tdBail() /* J twice */,
    ext: () => tdExtinguish(),
    guide: () => {},
  },
  /* the on-screen boxes (the shared display options): the minimap, the compass strip and the controls box for now; the page's other
     boxes (the PCE's, the P-51's) are not the tank's (sc 'none'). The tank's own readout comes with driving (T2) */
  uiItems: [
    { id: 'cmp', label: 'Compass strip', sel: '#cmp', g: 'Instruments', sc: 'none' /* comes with the tank's own readout (T2) */ },
    { id: 'mm', label: 'Minimap (O)', sel: '#mm', g: 'Instruments' },
    { id: 'help', label: 'Controls help (H)', sel: '#help', g: 'Instruments' },
    { id: 'hud', label: 'Tank readout', sel: '#hud', g: 'Instruments' },
    { id: 'hz', label: '', sel: '#hz', g: 'Instruments', sc: 'none' },
    { id: 'adf', label: '', sel: '#adf', g: 'Instruments', sc: 'none' },
    { id: 'coach', label: '', sel: '#coach', g: 'Instruments', sc: 'none' },
    { id: 'tq', label: '', sel: '#tq', g: 'Instruments', sc: 'none' },
    /* at an in-game gun, where to aim at every enemy in its reach (game mode; the sight rings piece): each its own switch, on by default */
    { id: 'obj', label: 'Objective marker (where to go next)', g: 'Aids' },
    { id: 'ring75', label: 'The 75 mm gun', g: 'Sight rings' },
    { id: 'ringMG', label: 'The machine guns', g: 'Sight rings' },
    { id: 'bandit', label: '', sel: '#bd,#bdt,#lead', g: 'Aids', sc: 'none' },
    { id: 'cross', label: '', sel: '#cross', g: 'Aids', sc: 'none' },
    { id: 'rkring', label: '', sel: '#rkip', g: 'Aids', sc: 'none' },
    { id: 'bmring', label: '', sel: '#ccip', g: 'Aids', sc: 'none' },
    { id: 'tThr', label: 'The lever (the accelerator)', sel: '#tThr', g: 'Touch controls', sc: 'mob' },
    { id: 'tCtx', label: "The station's own buttons", sel: '#tCtx', g: 'Touch controls', sc: 'mob' },
    { id: 'tStn', label: 'Station buttons 1-5', sel: '#tStn', g: 'Touch controls', sc: 'mob' },
    { id: 'trud', label: 'The lateral arrows', sel: '#tRL,#tRR', g: 'Touch controls', sc: 'mob' },
    { id: 'tweap', label: 'The FIRE button', sel: '#tFire', g: 'Touch controls', sc: 'mob' },
    { id: 'tbar', label: 'Top bar buttons (the pause button stays)', sel: '#tBar .tb:not(#tPause)', g: 'Touch controls', sc: 'mob' },
  ],
});
/* the driver's view through the M6 periscope: a narrow window (about 40 by 13 degrees) in black; and the tank's readout (speed, gear,
   engine, heading, the tracks slipping, her damage) in the top-left box at every station, as the other simulators keep theirs */
function tankHudLate() {
  let m = document.getElementById('tkPeri'),
    r;
  if (!m) {
    m = document.createElement('div');
    m.id = 'tkPeri';
    m.style.cssText = 'position:fixed;left:50%;top:44%;width:86vw;height:24vw;transform:translate(-50%,-50%);border-radius:1.2vw;box-shadow:0 0 0 200vmax #050505,inset 0 0 3vw rgba(0,0,0,.8);pointer-events:none;z-index:5;display:none';
    document.body.appendChild(m);
  }
  r = document.getElementById('hud') /* the readout in the top-left box, where the other simulators keep theirs */;
  if (r) r.style.zIndex = 6 /* over the periscope's and the vision blocks' black masks (z 5) */;
  const fp = camMode == 1 && !PHOTO.on && !ROAM.on && !paused;
  m.style.display = fp && TANK.peri ? '' : 'none';
  let bk = document.getElementById('tkBlk');
  if (!bk) {
    bk = document.createElement('div');
    bk.id = 'tkBlk';
    bk.style.cssText = 'position:fixed;left:0;top:50%;width:100vw;height:20vh;transform:translateY(-50%);box-shadow:0 0 0 200vmax #070707;pointer-events:none;z-index:5;display:none;background:repeating-linear-gradient(90deg,transparent 0 15.5vw,#070707 15.5vw 16.67vw)';
    document.body.appendChild(bk);
  }
  const sv = STATION.view();
  const blk = fp && STATION.stn === 1 && sv && sv.blk;
  bk.style.display = blk ? '' : 'none';
  /* in the cupola, his eyes are inside the turret's outside: it is not drawn while he looks out through the blocks */
  if (TANK.tur && blk) TANK.tur.material.visible = false /* after the sights' rule (gsightHud), which sets it each frame */;
  /* the readout, at every station and outside (the display options can hide it: 'Tank readout'), as the PCE's and the P-51's */
  if (r && started && !paused && !PHOTO.on) {
    const G = ['R', 'N', '1st', '2nd', '3rd', '4th', '5th'][DRV.gear],
      kmh = Math.round(Math.abs(DRV.v) * 3.6),
      hd = Math.round(((((-TANK.hdg * 180) / Math.PI) % 360) + 360) % 360),
      eng = DRV.engine ? Math.round(DRV.rpm / 10) * 10 + ' rpm' : DRV.crank > 0 ? 'STARTING' : 'OFF' + (DRV.battery ? '' : ', BATTERY OFF'),
      st = [DRV.shift > 0 ? 'SHIFTING' : '', DRV.slip ? '<span style="color:#ffd27a">SLIPPING</span>' : '', DRV.clutch > 0.5 ? 'CLUTCH' : '', DRV.park && Math.abs(DRV.v) < 0.1 ? 'PARKED' : ''].filter(Boolean).join(' &middot; ');
    const sn = camMode == 1 && STATION.view() ? STATION.view().name : 'CHASE VIEW',
      top = `<span style="letter-spacing:.06em;font-weight:600">${sn}</span><br>` /* the top line: where the player is */;
    r.innerHTML = top + (MOB
      ? `<b>${kmh}</b> km/h &nbsp;<b>${G}</b> &nbsp;HDG <b>${String(hd).padStart(3, '0')}</b>&deg;${st ? '<br>' + st : ''}`
      : `SPEED <b>${kmh}</b> km/h<br>GEAR <b>${G}</b>${st ? ' &middot; ' + st : ''}<br>ENGINE <b>${eng}</b><br>HEADING <b>${String(hd).padStart(3, '0')}</b>&deg;`);
    const d = tdText();
    if (d) r.innerHTML += '<br>' + d.replace(/^ &middot; /, '');
    const w = sarmText();
    if (w) r.innerHTML += '<br>' + w /* the weapon in hand, head out */;
    /* the screen's big notes (#kill) never over the readout, however tall it is */
    const k = document.getElementById('kill');
    if (k && !MOB && getComputedStyle(k).display !== 'none') {
      const a = r.getBoundingClientRect(),
        b = k.getBoundingClientRect();
      if (b.top < a.bottom + 12 && b.left < a.right + 12 && a.left < b.right) k.style.top = Math.round(a.bottom + 12) + 'px';
    }
  }
}
/* the tank's Hardcore options (the shared FM piece switches and saves them; the Hardcore tab shows them) */
SIMS.add({ id: 'm4a3', hcKeys: ['gearbox', 'start', 'roll', 'sights', 'rings', 'load', 'tracks', 'outside'] });
