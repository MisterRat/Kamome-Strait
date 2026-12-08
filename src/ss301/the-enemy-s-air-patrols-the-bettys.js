/* =====================================================================================================================
   THE ENEMY'S AIR PATROLS (PLAN_Roncador_SS-301 8; the user's choice of type, 2026-12-08: the G4M "Betty"). By day a Betty flies
   over a convoy's route at about 300 m (1,000 ft) at its cruising speed, 170 kt (combinedfleet.com, the G4M2 Model 22: cruise 170 kt at
   4,000 m, top speed 236 kt at 4,600 m, 1,000 kg of bombs, 7.7 mm nose and beam guns, 20 mm dorsal and tail cannon), round the convoy 8-12 km out (US Naval Technical Mission S-24: the
   Japanese air escort of convoys, the 901st Air Group's G4Ms and flying boats). At night none fly here.
   WHAT IT SEES: a surfaced boat's wake out to about 18 km by day; a periscope's feather within about 3 km (more when she makes way);
   a boat at periscope depth in clear water within about 1 km. Game mode halves its chances.
   WHAT IT DOES: it turns for her at full power (200 kt down low), comes down to 60 m, and if she is still on the surface its nose guns
   rake her from 900 m in; it drops two of its four 250 kg bombs set shallow (10 m) where she will be, 36 m apart, and its tail gunner
   fires as it pulls away. It reports her (the escorts go for the datum) and circles the spot for ten minutes; if she shows again (still
   surfaced, or a periscope) while it has bombs left, it makes a second run. Then it goes back to its patrol.
   THE GUNS' HARM: a burst on a surfaced boat holes the bridge and casing (a little damage, sometimes a man hit on the bridge); a boat
   that has dived is safe from them.
   The bombs' harm: the depth charges' rings scaled to 250 kg by the cube root (rupture 5.2 m, serious 10.5 m, shaking 22 m).
   HER WARNING: the SD radar (surfaced, non-directional) gives a large plane's range at about 20 miles (36 km here scaled down to
   22 km, the manual's 12-20 miles for large planes above 1,000 ft); the lookouts call it at about 12 km by day.
   ===================================================================================================================== */
const SAIR = { L: [], geo: null };
function airReset() {
  for (const a of SAIR.L) scene.remove(a.m);
  SAIR.L.length = 0;
}
/* a Betty: round (cx, cz) at radius r, or inbound from (x, z) */
function airMake(cx, cz, r, x, z) {
  if (!SAIR.geo) SAIR.geo = new GX.Acc().add(MODELS.get('jp-g4m')).geometry();
  const m = new THREE.Mesh(SAIR.geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }));
  GX.far(m, 0.6);
  m.rotation.order = 'YXZ';
  scene.add(m);
  const a = { m, p: new THREE.Vector3(x !== undefined ? x : cx + r, OCEAN.Y + 300, z !== undefined ? z : cz), yw: 0, v: 87, mode: 'patrol', cx, cz, r, bombs: 4, t: 0, seen: 0, sd: 0, look: 0, roll: 0, guns: 0 };
  SAIR.L.push(a);
  return a;
}
function airStep(h) {
  const day = (WX.lt || 0) <= 0.35,
    surf = SUBP.d < 2.5,
    showing = SCOPE.up > 0.3 && SUBP.d - scopeH() < -0.3,
    k = gmK();
  for (const a of SAIR.L.slice() /* a copy: one shot down leaves the list */) {
    a.t += h;
    if (a.mode === 'down') {
      airFall(a, h);
      continue;
    }
    if (a.smoke && (a.smT = (a.smT || 0) - h) <= 0) (a.smT = 0.25), gunFx(a.p.clone(), 0x2a2a2a, 3, 12, 4, 1, false) /* a smoking engine */;
    const dx = pos.x - a.p.x,
      dz = pos.z - a.p.z,
      r = Math.hypot(dx, dz);
    /* her warnings: the SD surfaced, the lookouts by day */
    if (surf && !a.sd && r < 22000) (a.sd = 1), subSay('SD CONTACT: A PLANE AT ' + Math.round(r / 1852) + ' MILES, CLOSING', 'RADAR');
    if (surf && day && !a.look && r < 12000) (a.look = 1), subSay('AIRCRAFT! A TWIN-ENGINED BOMBER BEARING ' + pad3(brgOf(-dx, -dz)) + '. A BETTY', 'LOOKOUT');
    if (r > 26000) a.sd = a.look = 0;
    /* its search */
    if (day && a.mode !== 'attack' && !a.practice) {
      const p = surf && r < 18000 ? 0.25 : showing && r < 3000 ? 0.012 * (Math.abs(SUBP.u) > 1.5 ? 3 : 1) : SUBP.d < 14 && r < 1000 ? 0.003 : 0;
      if (p && Math.random() < p * h * k && (a.mode === 'patrol' || (a.bombs > 0 && a.mode === 'circle' && a.circT < 550))) /* a second run only once it has turned away and come round */ {
        a.mode = 'attack';
        a.guns = 0;
        a.dat = { x: pos.x, z: pos.z };
        if (r < 14000) subSay('THE PLANE HAS SEEN US! IT IS TURNING IN', 'LOOKOUT');
      }
    }
    if (a.mode === 'attack' && surf && day) a.dat = { x: pos.x + vel.x * 3.5, z: pos.z + vel.z * 3.5 } /* she is still in sight: it aims where she will be when the bombs go off (3.3 s to sink to 10 m) */;
    /* where it flies */
    let tx, tz, alt;
    if (a.mode === 'attack') ((tx = a.dat.x), (tz = a.dat.z), (alt = 60), (a.v = 103)) /* 200 kt: full power down low */;
    else if (a.mode === 'circle') {
      const ang = Math.atan2(a.p.z - a.dat.z, a.p.x - a.dat.x) + 0.6;
      ((tx = a.dat.x + Math.cos(ang) * 1500), (tz = a.dat.z + Math.sin(ang) * 1500), (alt = 200), (a.v = 80));
      if ((a.circT -= h) <= 0) a.mode = 'patrol';
    } else if (a.mode === 'pass') ((tx = a.p.x + Math.cos(a.yw) * 2000), (tz = a.p.z - Math.sin(a.yw) * 2000), (alt = a.alt || 300), (a.v = a.vp || 77)) /* a practice run: straight on */;
    else {
      /* round its convoy, or its point, keeping to the right */
      const C = a.conv && a.conv.guide && !a.conv.guide.t.dead ? a.conv.guide.m.position : { x: a.cx, z: a.cz },
        ang = Math.atan2(a.p.z - C.z, a.p.x - C.x) + 0.35;
      ((tx = C.x + Math.cos(ang) * a.r), (tz = C.z + Math.sin(ang) * a.r), (alt = 300), (a.v = 87)) /* 170 kt: its cruise */;
    }
    let e = Math.atan2(-(tz - a.p.z), tx - a.p.x) - a.yw;
    e = Math.atan2(Math.sin(e), Math.cos(e));
    a.yw += Math.max(-0.07 * h, Math.min(0.07 * h, e)) /* a rate-one turn and a bit: about 4 deg a second */;
    a.roll += (-Math.max(-0.5, Math.min(0.5, e * 1.5)) - a.roll) * Math.min(1, h * 1.5);
    a.p.x += Math.cos(a.yw) * a.v * h;
    a.p.z -= Math.sin(a.yw) * a.v * h;
    a.p.y += (OCEAN.Y + alt - a.p.y) * Math.min(1, h * 0.25);
    a.m.position.copy(a.p);
    a.m.rotation.set(0, a.yw, 0);
    a.m.rotateX(a.roll);
    /* the guns: the nose guns on the run in, the tail cannon going away, while she is on the surface */
    if (a.mode === 'attack' && surf && !(a.guns & 1) && r < 900 && a.p.y < OCEAN.Y + 150) ((a.guns |= 1), airStrafe('THE PLANE IS STRAFING US! BULLETS ACROSS THE BRIDGE'));
    if (a.mode === 'circle' && surf && !(a.guns & 2) && r > 150 && r < 700) ((a.guns |= 2), airStrafe("THE BETTY'S TAIL GUNNER IS FIRING ON US"));
    /* the drop: over the datum, two bombs set shallow, 36 m apart along its track */
    if (a.mode === 'attack' && Math.hypot(a.dat.x - a.p.x, a.dat.z - a.p.z) < 70 && a.p.y < OCEAN.Y + 120) {
      if (a.bombs > 0) {
        const off = (a.dmg || 0) >= 3 ? 40 + Math.random() * 60 : 0 /* hit on its run in: the bomb-aimer spoiled */,
          oa = Math.random() * Math.PI * 2;
        for (const al of [-18, 18])
          SASW.charges.push({ x: a.dat.x + Math.cos(a.yw) * al + Math.cos(oa) * off, z: a.dat.z - Math.sin(a.yw) * al + Math.sin(oa) * off, y: OCEAN.Y, set: OCEAN.Y - 10, k: 1.36 });
        a.bombs -= 2;
        subSay('BOMBS! THE PLANE HAS DROPPED ON US', 'LOOKOUT');
        subAswAlarm(a.dat.x, a.dat.z, 'THE PLANE IS CALLING THE ESCORTS');
      }
      a.mode = 'circle';
      a.circT = 600;
    }
  }
}
/* shot down: it rolls over, burning, and goes into the sea */
function airFall(a, h) {
  a.vy = (a.vy || 0) + 6 * h;
  a.roll += 0.6 * h;
  a.p.x += Math.cos(a.yw) * a.v * h;
  a.p.z -= Math.sin(a.yw) * a.v * h;
  a.p.y -= (10 + a.vy) * h;
  a.m.position.copy(a.p);
  a.m.rotation.set(0, a.yw, 0);
  a.m.rotateX(a.roll);
  a.m.rotateZ(-Math.min(0.6, a.vy * 0.03));
  if ((a.smT = (a.smT || 0) - h) <= 0) (a.smT = 0.12), gunFx(a.p.clone(), 0xff8030, 3, 6, 0.4, 0, true), gunFx(a.p.clone(), 0x1c1c1c, 4, 16, 6, 1, false);
  if (a.p.y <= OCEAN.Y) {
    gunSplash(a.p, { splash: 2.5, blast: null });
    scene.remove(a.m);
    SAIR.L.splice(SAIR.L.indexOf(a), 1);
  }
}
/* a burst from its guns on a surfaced boat */
function airStrafe(say) {
  subSay(say, 'LOOKOUT');
  const hcK = FM.on ? 1 : 0.5;
  SUBP.dmg = Math.min(1, SUBP.dmg + 0.02 * hcK);
  if (Math.random() < 0.35 * hcK) subSay('A MAN HIT ON THE BRIDGE! GET HIM BELOW', 'BRIDGE');
}
/* the SD's line on the radar panel */
function airSD() {
  if (SUBP.d > 2.6) return '';
  let best = 1e9;
  for (const a of SAIR.L) if (a.mode !== 'down') best = Math.min(best, Math.hypot(pos.x - a.p.x, pos.z - a.p.z));
  return best < 22000 ? 'SD: A PLANE AT ' + (best / 1852).toFixed(0) + ' MILES' : 'SD: NOTHING';
}
