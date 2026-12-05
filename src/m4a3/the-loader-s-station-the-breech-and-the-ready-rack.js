/* THE LOADER (station 3; PLAN_M4A3_Sherman_Tank 5.3; FM 17-67 par. 17 and 20). He stands on the turret basket left of the in-game gun: the
   breech (the M3's semi-automatic sliding wedge, horizontal in the M34A1: it recoils with the in-game gun and its guard), the coaxial .30 on the
   right of the in-game gun, the turret's ready rack at his feet, the floor bins below. While the player is the loader he loads every round
   himself:
     the in-game gun empty, the round called on the box: Space takes one (from the ready rack, quick, else from the floor bins, slow);
     then the ram: Space when the marker is in the green (the shared drill framework's timing bar); a fumble costs a second and a half;
     "UP" when it is home.
   Hardcore 'load': the loader's real times (game mode about half), and he takes the kind Q / E point at (his own choice, which may not
   be the round called): a wrong round stays in the in-game gun until it is fired. The model is the turret's inside, seen only from here: the
   tank's outside is not drawn while he is in it. */
/* the turret's inside: see ldrBuild */
const LDR = { g: null, br: null, rnd: null, ph: 'idle', t: 0, B: null, pick: 'HE', fum: 0 };
function ldrBuild() {
  if (LDR.g || !TANK.tur) return;
  const { part, bx, cyl } = GX,
    WH_ = 0xd9d6c8,
    GR = 0x6b6b62,
    DK = 0x2a2a26,
    BR = 0xb89a4a /* brass */,
    mat = () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x34332d }),
    mesh = (P) => new THREE.Mesh(new GX.Acc().add(P, new GX.M4()).geometry(), mat());
  /* THE TURRET'S INSIDE (its frame: forward +x, right +z; the ring 69 in, 0.88 m round; the roof 0.71 m over the hull's deck; the
     basket floor 0.95 m below it). From References/M4A3/Interior photos: the restored turret seen from the commander's place and the
     gunner's controls (TM, RA PD 12412), and the crew-stations notes: the walls white enamel; the ring's traverse gear; the gunner right
     of the gun, the elevating handwheel on the mount, the traverse handwheel and the hydraulic traverse control handle before him,
     the stabilizer's control box and pump, the azimuth indicator on the ring, the periscope and the direct telescope; the commander's
     raised seat behind him, the radio (SCR-528) in the bustle; the loader left of the gun on his round fold-up seat, the 2-inch smoke
     mortar through the roof at his front, his periscope and oval hatch; the skeletonized basket, its floor doors over the wet
     stowage (all the 75 rounds under the turret floor), the interphone boxes, the fire extinguisher, the .30's boxes */
  const OD = 0x58603a,
    BLK = 0x1e1e1c,
    RED = 0xa02a20,
    Y0 = -0.95 /* the basket floor */,
    RY = 0.71 /* the roof */,
    P = [];
  /* the walls: panels round the turret's own plan (as the outside's, 6 cm in: the rounded front, the sides, the high bustle), no gaps;
     the roof and the basket floor solid plates (GX.plan); under the ring the hull's inside, dark, so the ground never shows */
  const PL = [];
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * Math.PI;
    PL.push([Math.cos(a) * 0.9, Math.sin(a) * 0.88]);
  }
  PL.push([-0.55, 0.88], [-1.02, 0.76], [-1.2, 0.5], [-1.22, 0], [-1.2, -0.5], [-1.02, -0.76], [-0.55, -0.88]);
  for (let i = 0; i < PL.length; i++) {
    const [x0, z0] = PL[i],
      [x1, z1] = PL[(i + 1) % PL.length],
      L = Math.hypot(x1 - x0, z1 - z0);
    P.push(part(bx(L + 0.04, 0.76, 0.04), WH_, (x0 + x1) / 2, 0.34, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0));
  }
  P.push(GX.plan(PL, 0.03, WH_, RY) /* the roof */);
  const FL = [];
  for (let i = 0; i < 24; i++) FL.push([Math.cos((i / 24) * Math.PI * 2) * 0.84, Math.sin((i / 24) * Math.PI * 2) * 0.84]);
  P.push(GX.plan(FL, 0.03, 0xbdbab0, Y0 - 0.03) /* the basket floor (tread plate) */);
  /* the hull's inside under the ring, in the hull's own frame (it does not turn with the turret): the floor 1.43 m under the roof, the
     sponsons' walls and the bulkheads fore (the driver's compartment) and aft (the engine's firewall) from the floor to the roof, and the
     hull roof round the turret ring's opening; painted white inside, as the turret */
  const H = [];
  H.push(part(bx(3.65, 0.03, 2.3), 0x8a877c, -0.4, -1.43, 0) /* the floor */);
  for (const z of [-1.15, 1.15]) H.push(part(bx(3.65, 1.43, 0.04), WH_, -0.4, -0.715, z) /* the sponsons' insides */);
  for (const x of [1.45, -2.2]) H.push(part(bx(0.04, 1.43, 2.3), WH_, x, -0.715, 0) /* the bulkheads fore and aft */);
  H.push(part(bx(0.55, 0.03, 2.3), WH_, 1.175, -0.015, 0), part(bx(1.3, 0.03, 2.3), WH_, -1.55, -0.015, 0) /* the roof, ahead of and behind the ring */);
  for (const z of [-1, 1]) H.push(part(bx(1.8, 0.03, 0.25), WH_, 0, -0.015, z * 1.025) /* the roof, either side of it */);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    P.push(part(bx(0.17, 0.05, 0.035), BLK, Math.cos(a) * 0.86, -0.02, Math.sin(a) * 0.86, 0, -a + Math.PI / 2, 0) /* the ring's gear */);
  }
  for (const [x, z] of [[0.3, -0.35], [-0.3, -0.35], [-0.3, 0.1], [0.3, 0.1]]) P.push(part(bx(0.5, 0.012, 0.36), 0x9d9a90, x, Y0 + 0.02, z) /* its doors over the wet bins */);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    P.push(part(cyl(0.025, 0.025, 0.93, 6), 0xbdbab0, Math.cos(a) * 0.82, Y0 / 2, Math.sin(a) * 0.82) /* the basket's posts (skeletonized: no mesh) */);
  }
  /* the gunner (right of the gun): his seat and back, the elevating handwheel on the mount, the traverse handwheel and the hydraulic
     traverse control handle, the azimuth indicator on the ring, the stabilizer's control box and pump, the foot switches, his periscope's
     body coming down from the roof, the direct telescope beside the gun */
  P.push(part(cyl(0.17, 0.17, 0.06, 12), BLK, 0.05, -0.45, 0.45), part(bx(0.05, 0.3, 0.32), BLK, -0.16, -0.27, 0.45), part(cyl(0.025, 0.025, 0.5, 6), WH_, 0.05, -0.72, 0.45));
  P.push(part(cyl(0.14, 0.14, 0.025, 14), BLK, 0.42, -0.08, 0.24, Math.PI / 2, 0, 0), part(cyl(0.02, 0.02, 0.12, 6), BLK, 0.42, -0.08, 0.31, Math.PI / 2, 0, 0) /* the elevating handwheel */);
  P.push(part(bx(0.3, 0.3, 0.26), OD, 0.48, -0.42, 0.56) /* the traverse gear box and motor */, part(cyl(0.15, 0.15, 0.025, 14), BLK, 0.34, -0.25, 0.56, 0, 0, Math.PI / 2 - 0.5) /* the traverse handwheel */);
  P.push(part(cyl(0.03, 0.03, 0.22, 8), BLK, 0.36, -0.05, 0.44, 0.3, 0, 0), part(cyl(0.045, 0.045, 0.1, 8), BLK, 0.36, 0.06, 0.48) /* the traverse control handle */);
  P.push(part(cyl(0.09, 0.09, 0.05, 14), 0x2a2a28, 0.55, 0.0, 0.66, Math.PI / 2, -0.8, 0), part(cyl(0.075, 0.075, 0.01, 14), 0xe8e4d4, 0.57, 0.0, 0.68, Math.PI / 2, -0.8, 0) /* the azimuth indicator */);
  P.push(part(bx(0.22, 0.26, 0.12), OD, 0.12, 0.05, 0.8) /* the stabilizer's control box */, part(bx(0.25, 0.22, 0.2), OD, 0.3, -0.7, 0.4) /* its pump */);
  P.push(part(bx(0.1, 0.03, 0.08), BLK, 0.35, -0.9, 0.38), part(bx(0.1, 0.03, 0.08), BLK, 0.35, -0.9, 0.5) /* the foot switches: the 75 and the coax */);
  P.push(part(bx(0.12, 0.5, 0.1), WH_, 0.52, 0.42, 0.36) /* the periscope M4's body */, part(bx(0.16, 0.1, 0.16), BLK, 0.42, 0.18, 0.36) /* its eyepiece and brow pad */);
  P.push(part(bx(0.2, 0.18, 0.1), OD, 0.5, 0.2, 0.76) /* the oil tank on the right wall */);
  /* the commander: his raised seat right rear, his interphone box beside the gunner's; the radio in the bustle */
  P.push(part(cyl(0.16, 0.16, 0.06, 12), BLK, -0.45, -0.05, 0.45), part(cyl(0.03, 0.03, 0.9, 6), WH_, -0.45, -0.5, 0.45));
  for (const [x, z] of [[-0.05, 0.83], [0.15, -0.84], [-0.7, -0.72]]) P.push(part(bx(0.12, 0.16, 0.07), OD, x, 0.2, z) /* interphone control boxes */);
  P.push(part(bx(0.36, 0.36, 0.6), OD, -1.0, 0.05, 0.05), part(bx(0.36, 0.22, 0.5), OD, -0.98, 0.36, 0.05) /* the radio: receiver and transmitter */);
  for (let i = 0; i < 4; i++) P.push(part(cyl(0.025, 0.025, 0.02, 8), BLK, -0.81, 0.1 + i * 0.06, -0.12 + (i % 2) * 0.1, 0, 0, Math.PI / 2) /* its dials */);
  /* the loader: his round fold-up seat, the smoke mortar through the roof, the ready rack at his feet, the fire extinguisher, the .30
     boxes, the water can */
  P.push(part(cyl(0.18, 0.18, 0.06, 14), BLK, -0.15, -0.5, -0.5), part(cyl(0.025, 0.025, 0.42, 6), WH_, -0.15, -0.73, -0.5));
  P.push(part(cyl(0.035, 0.035, 0.5, 10), OD, 0.35, RY - 0.22, -0.6, 0.35, 0, 0.35) /* the 2-inch smoke mortar */, part(bx(0.1, 0.08, 0.1), OD, 0.33, RY - 0.48, -0.66));
  P.push(part(bx(0.5, 0.26, 0.42), 0x55524a, -0.25, -0.7, -0.5) /* the ready rack */);
  for (let i = 0; i < 4; i++) P.push(part(cyl(0.045, 0.045, 0.66, 10), BR, -0.25, -0.53, -0.66 + i * 0.1, 0, 0, Math.PI / 2));
  P.push(part(cyl(0.07, 0.07, 0.42, 10), RED, -0.42, 0.0, -0.8), part(cyl(0.02, 0.02, 0.08, 6), BLK, -0.42, 0.25, -0.8) /* the fire extinguisher */);
  for (let i = 0; i < 3; i++) P.push(part(bx(0.28, 0.17, 0.1), OD, -0.55 + i * 0.3, -0.86, -0.72) /* .30 ammunition boxes */);
  P.push(part(bx(0.3, 0.35, 0.16), OD, -0.7, -0.75, 0.62) /* the water can */);
  P.push(part(bx(0.28, 0.2, 0.06), 0x50503c, -0.05, 0.35, -0.82) /* the loader's periscope spares box */);
  /* the dome light and the ventilator fan in the roof */
  P.push(part(cyl(0.06, 0.07, 0.04, 10), 0xe8e0b0, 0.1, RY - 0.03, 0.05), part(cyl(0.12, 0.12, 0.08, 12), OD, -0.4, RY - 0.05, -0.05));
  LDR.g = mesh(P);
  LDR.g.visible = false;
  TANK.tur.add(LDR.g);
  LDR.h = mesh(H);
  LDR.h.visible = false;
  LDR.h.position.set(M4A3.K.TX, M4A3.K.DECK, 0) /* the ring's centre on the hull roof, in the hull's frame */;
  TANK.mesh.add(LDR.h);
  /* the breech, its guard and the coax: on the in-game gun (they recoil and elevate with it); its frame: the tube along +x, the breech face
     0.95 m behind the trunnions */
  const Q = [
    part(bx(0.42, 0.3, 0.3), GR, -0.75, 0, 0) /* the breech ring and block */,
    part(bx(0.06, 0.24, 0.22), DK, -0.97, 0, 0) /* the block's face */,
    part(bx(0.7, 0.04, 0.04), WH_, -1.3, 0.2, -0.24),
    part(bx(0.7, 0.04, 0.04), WH_, -1.3, 0.2, 0.24),
    part(bx(0.04, 0.04, 0.52), WH_, -1.64, 0.2, 0) /* the recoil guard */,
    part(bx(0.75, 0.26, 0.02), WH_, -1.3, -0.17, -0.26) /* the guard's deflector plate on the loader's side (below the breech's line: he loads over it) */,
    part(bx(0.4, 0.22, 0.4), 0x6b6a52, -1.3, -0.25, 0) /* the shell catcher (canvas) under the guard */,
    part(cyl(0.05, 0.05, 0.85, 10), GR, -0.3, 0.16, 0, 0, 0, Math.PI / 2) /* the recoil cylinder over the gun */,
    part(cyl(0.05, 0.05, 0.85, 10), GR, -0.3, -0.16, 0, 0, 0, Math.PI / 2) /* and under it */,
    part(bx(0.5, 0.06, 0.06), BR, -0.2, 0.0, 0.2) /* the direct telescope M70F */,
    part(bx(0.6, 0.11, 0.1), DK, -0.45, 0.02, 0.26) /* the coax's receiver */,
    part(bx(0.18, 0.16, 0.12), 0x4a4d3a, -0.5, -0.12, 0.26) /* its ammunition box */,
  ];
  LDR.br = mesh(Q);
  LDR.br.visible = false;
  TANK.gun.add(LDR.br);
  /* the round in his hands */
  LDR.rnd = new THREE.Mesh(new GX.Acc().add([part(cyl(0.045, 0.045, 0.66, 10), BR, 0, 0, 0, 0, 0, Math.PI / 2), part(cyl(0.035, 0.045, 0.2, 10), 0x6a6050, 0.42, 0, 0, 0, 0, Math.PI / 2)], new GX.M4()).geometry(), mat());
  LDR.rnd.visible = false;
  TANK.tur.add(LDR.rnd);
}
const ldrHere = () => camMode == 1 && STATION.stn === 3 && STATION.sub === 0 && !PHOTO.on && !ROAM.on /* at the breech (his second view is head out, at the .50) */;
/* Space at the loader's station: take a round, or ram it */
function ldrSpace() {
  if (LDR.ph === 'idle') {
    if (G75.loaded || G75.loading) return note('LOADER: THE GUN IS LOADED');
    const id = FM.use('load') ? LDR.pick : G75.call,
      fromReady = G75.ready[id] > 0;
    if (!fromReady && G75.floor[id] <= 0) return note('NO ' + id + ' LEFT');
    if (fromReady) G75.ready[id]--;
    else G75.floor[id]--;
    LDR.id = id;
    LDR.ph = 'take';
    LDR.t = (fromReady ? 1.6 : 4.8) * (FM.use('load') ? 1 : 0.6);
    LDR.from = fromReady ? 'READY RACK' : 'FLOOR';
    return;
  }
  if (LDR.ph === 'ram') {
    if (barHit(LDR.B)) {
      G75.loaded = LDR.id;
      LDR.ph = 'idle';
      say75('LOADER', 'UP');
      if (LDR.id !== G75.call) note('LOADER: ' + LDR.id + ' UP - THE CALL WAS ' + G75.call);
    } else ((LDR.ph = 'fumble'), (LDR.t = 1.5), note('LOADER: FUMBLED THE RAM'));
  }
}
/* each frame: the player's loading, the inside shown only from his station, the round in his hands */
function ldrStep(dt) {
  const here = ldrHere();
  if (here && !LDR.g) ldrBuild();
  G75.playerLoads = here;
  if (!LDR.g) return;
  LDR.g.visible = LDR.br.visible = LDR.h.visible = here;
  if (here) TANK.mesh.material.visible = TANK.tur.material.visible = TANK.gun.material.visible = false;
  else if (!DCOMP.g || !DCOMP.g.visible) TANK.mesh.material.visible = true;
  if (LDR.ph === 'take' && (LDR.t -= dt * g75LoadRate()) <= 0) /* the breech bobbing with the stabilizer on the move (Hardcore) */ (LDR.ph = 'ram'), (LDR.B = barMake({ hc: FM.use('load') }, 0.22));
  if (LDR.ph === 'fumble' && (LDR.t -= dt) <= 0) (LDR.ph = 'ram'), (LDR.B = barMake({ hc: FM.use('load') }, 0.22));
  if (LDR.ph === 'ram') barStep(LDR.B, dt);
  if (!here && LDR.ph !== 'idle') {
    /* he left with a round in his hands: it goes back */
    if (G75.ready[LDR.id] < G75.READY) G75.ready[LDR.id]++;
    else G75.floor[LDR.id]++;
    LDR.ph = 'idle';
  }
  LDR.rnd.visible = here && LDR.ph !== 'idle';
  if (LDR.rnd.visible) {
    const f = LDR.ph === 'take' ? 0.3 : 1;
    LDR.rnd.position.set(-0.25 + f * 0.0, -0.53 + f * 0.85, -0.55 + f * 0.45);
  }
  dbShow('loadBox', here && started && !paused && !DRILL.menu ? { h: ldrText(), pic: LDR.ph === 'ram' ? (g, w, h) => drillBar(g, w, h, 70, LDR.B, 'RAM IT HOME: SPACE IN THE GREEN') : null } : null, 'right' /* under the minimap: the foot is the gunner's readout's (the user's, 2026-12-05) */);
}
function ldrText() {
  const hc = FM.use('load');
  return (
    '<b style="color:#9fc3d6">LOADER</b> &middot; CALL <b>' + G75.call + '</b>' + (hc ? ' &middot; YOUR HAND ON <b>' + LDR.pick + '</b> (Q / E)' : '') +
    '<br>' +
    (G75.loaded ? '<b style="color:#9fe39a">' + G75.loaded + ' UP</b> - wait for the shot' : LDR.ph === 'take' ? 'Taking ' + LDR.id + ' from the ' + LDR.from + '...' : LDR.ph === 'ram' ? 'Ram it home: <b>Space</b> in the green' : LDR.ph === 'fumble' ? 'Fumbled: again...' : '<b>Space</b> takes a round')
  );
}
/* Q / E at the loader's station in Hardcore: which kind his hand goes to */
function ldrPick(d) {
  const i = (G75.ORDER.indexOf(LDR.pick) + d + 3) % 3;
  LDR.pick = G75.ORDER[i];
  note('LOADER: HAND ON ' + LDR.pick);
}
