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
    [x, z] = F.w(10, 650 + 22.35 / 2 + 1.5 + 8.31 / 2) /* the tender's half-beam, the fenders, her half-beam */;
  return { F, x, z, yw: F.ryA /* the tender's own heading (her model's bow, +x, along the shore) */ };
}
/* her bow's direction in the world (the shared vehicle's forward), from her heading alone */
const subFwd = (v) => v.set(-Math.sin(SUB.hdg), 0, -Math.cos(SUB.hdg));
function subBuild() {
  if (SUB.s) return;
  SUB.s = SUBS.make('us-roncador', { side: 'us', name: 'USS Roncador', d: 0 });
  SUB.s.player = true /* the player's boat: not one of the world's */;
}
/* each frame: her boat at pos with her heading (SUBS lays her in the sea: its pose runs on HOOKS.tick) */
function subPose() {
  const s = SUB.s;
  if (!s) return;
  s.p.x = pos.x;
  s.p.z = pos.z;
  s.yw = SUB.hdg + Math.PI / 2 /* the vehicle's yaw (bow -z) into SUBS's (bow +x) */;
  s.v.set(0, 0, 0);
}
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
  canStep: () => false /* she lies alongside the tender: no physics until handling (R1) */,
  pose: () => subPose(),
  /* first person: the Officer of the Deck on the bridge, looking with the head (the shared look turns right for +viewYaw) */
  eye: (P, D) => {
    if (!SUB.s) return 65;
    SUB.toW(P.copy(SUB.EYE));
    const yw = -viewYaw,
      cp = Math.cos(viewPitch);
    SUB.toW(D.set(cp * Math.cos(yw), Math.sin(viewPitch), -cp * Math.sin(yw)), true);
    return 65;
  },
  /* the chase camera: astern of her and above, level */
  chase: (dt, cp, cu, T) => {
    cp.lerp(subFwd(SC.chase).multiplyScalar(-75 * chaseZ).add(pos).setY(pos.y + 22 * chaseZ), 1 - Math.exp(-3 * dt));
    cu.set(0, 1, 0);
    subFwd(T).multiplyScalar(25).add(pos);
    T.y = pos.y + 4;
  },
  near: () => 0.1,
  spawn: () => {
    subBuild();
    const b = subBerth();
    SUB.hdg = b.yw - Math.PI / 2 /* SUBS's heading (bow +x) into the vehicle's (bow -z) */;
    pos.set(b.x, typeof coastSea === 'function' ? coastSea() : OCEAN.Y, b.z);
    q.setFromAxisAngle(SUB.YAX, SUB.hdg);
    vel.set(0, 0, 0);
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
  aimY: () => pos.y + 5,
  bind: [
    /* id, doc word, keyboard codes, controller button (null = none). The boat's own controls arrive with each phase; the shared rows
       (camera, menus, map, sound, graphics, photo) work from the start */
    ['pitchUp', '', [], null],
    ['pitchDn', '', [], null],
    ['rollL', '', [], null],
    ['rollR', '', [], null],
    ['rudL', '', [], null],
    ['rudR', '', [], null],
    ['thrUp', '', [], null],
    ['thrDn', '', [], null],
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
  ],
  act: {
    camera: () => {
      if (ROAM.on) return roamExit();
      camMode ^= 1;
      if (camMode == 1) orbReset();
    },
    clear: () => (ROAM.on ? roamExit() : roamEnter()),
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
    { id: 'hud', label: 'Boat readout', sel: '#hud', g: 'Instruments', sc: 'none' },
    { id: 'hz', label: '', sel: '#hz', g: 'Instruments', sc: 'none' },
    { id: 'adf', label: '', sel: '#adf', g: 'Instruments', sc: 'none' },
    { id: 'coach', label: '', sel: '#coach', g: 'Instruments', sc: 'none' },
    { id: 'tq', label: '', sel: '#tq', g: 'Instruments', sc: 'none' },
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
  ],
  kbDoc: [],
  padDoc: [],
});
