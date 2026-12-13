/* =====================================================================================================================
   STATION 8, THE GUNS, AND STATION 9, THE RADIO (R5, PLAN_Roncador_SS-301 5.8-5.9)
   THE 5"/25 (Mk 17 on her deck aft of the fairwater): 655 m/s, about 14,500 yd at 40 degrees; a round every 4 s with a good crew;
   about 120 rounds stowed. Battle surface only (Current Doctrine 5602: small craft, and only when worth the risk). At the gun: the crew
   takes 25 s to man it after she surfaces; the view is the pointer's; Q / E or drag trains, the mouse's pitch with the set range
   (PgUp / PgDn, 200 yd a step) lays it; F or Space fires. The shells fly by the world's one drag law (BAL), its factor fitted here
   to the range at 40 degrees (its figures in GSPEC['5in25'], the guns' shared parts). A hit does 14 hit points (a 54 lb shell): a
   picket boat or lugger takes three or four.
   THE RADIO: the messages from the shore (the Fox) and her own; Space at the radio sends a contact report on the TDC's target
   (War Instructions 506-512: presence, position, composition, course first, facts only); the enemy's direction finders hear it, and
   the escorts are sharper for half an hour after (War Instructions 916).
   ===================================================================================================================== */
{
  const F = SUBIN.F,
    DECK = SUBIN.DECK,
    P = SUBIN.P,
    { part, bx } = GX;
  /* the radio room, aft of the control room on the starboard side: the receivers' racks and the operator's desk */
  P.push(part(bx(1.6, 1.3, 0.5), 0x4a5650, F(174), DECK + 1.5, 1.7), part(bx(1.6, 0.06, 0.6), 0x6b5a3c, F(174), DECK + 0.85, 1.55));
  for (let i = 0; i < 4; i++) P.push(part(bx(0.34, 0.24, 0.05), 0x22262a, F(174) - 0.6 + i * 0.4, DECK + 1.55, 1.44));
  SUBIN.STN[8] = [{ name: 'THE 5"/25 DECK GUN', e: [F(150) - 1.2, 7.5 * 0.3048 + 1.65, 0.4], yaw: Math.PI, pitch: 0, gun: true, gm: '5in25', fov: 50, panel: 'gun' }];
  SUBIN.STN[9] = [{ name: 'RADIO ROOM', e: [F(174), DECK + 1.62, 0.2], yaw: -Math.PI / 2, pitch: -0.15, inside: true, fov: 72, panel: 'radio' }];
}
const SGUN = { man: 0, rng: 2000, cool: 0, ammo: 120, shells: [], fired: 0, hits: 0, tr: Math.PI, el: 0.04 };
const SRAD = { msgs: [] };
function subRadio(txt) {
  const h = (SUBB.patrolT || SUBP.t) / 3600;
  SRAD.msgs.unshift([h.toFixed(1) + ' h', txt]);
  SRAD.msgs.length = Math.min(SRAD.msgs.length, 12);
}
function subGunReset() {
  Object.assign(SGUN, { man: 0, rng: 2000, cool: 0, ammo: 120, fired: 0, hits: 0, tr: Math.PI, el: 0.04 });
  for (const s of SGUN.shells) scene.remove(s.o);
  SGUN.shells.length = 0;
  SRAD.msgs.length = 0;
}
const subAtGun = () => camMode == 1 && !orbitOn && STATION.stn === 8 && STATION.sub === 0;
function subGunFire() {
  if (subUnder() || SUBP.d > 1) return note('SHE IS DOWN: NO GUN ACTION');
  if (SGUN.man < 1) return note('THE GUN CREW IS STILL COMING UP');
  if (SGUN.cool > 0 || SGUN.ammo <= 0) return SGUN.ammo <= 0 && note('NO MORE 5-INCH');
  const S = GSPEC['5in25'];
  SGUN.cool = FM.on ? S.dt : 3;
  SGUN.ammo--;
  SGUN.fired++;
  /* along the gun as it lies (it follows the pointer and trainer at its hand wheels' rates: subGunStep) */
  const spread = S.spread * (FM.on ? 1 : 2 / 3),
    p = subMuzzle('5in25'),
    D = SUB.toW(new THREE.Vector3(Math.cos(SGUN.tr), 0, -Math.sin(SGUN.tr)), true).setY(0).normalize(),
    el = SGUN.el;
  D.applyAxisAngle(new THREE.Vector3(0, 1, 0), gss() * spread);
  const vel0 = D.multiplyScalar(Math.cos(el) * S.mv).setY(Math.sin(el + gss() * spread * 0.3) * S.mv).add(vel);
  const o = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd080 }));
  o.position.copy(p);
  scene.add(o);
  SGUN.shells.push({ p, v: vel0, o, t: 0 });
  gunFx(p, 0xffb050, S.flash * 0.6, S.flash * 2, 0.12, 0, true) /* the flash */;
  gunSnd(S.snd, null, 1);
}
function subGunStep(h) {
  if (SGUN.cool > 0) SGUN.cool -= h;
  const want = subAtGun() && !subUnder() && SUBP.d < 1 && SUBP.state === 'surf';
  SGUN.man = want ? Math.min(1, SGUN.man + h / 25) : 0;
  /* the pointer and trainer lay it where the view looks, at the hand wheels' rates (about 10 degrees a second training, 8 elevating;
     game mode half as fast again); the elevation is the range's from the table, with the pointer's own correction */
  if (want) {
    sgunAutoRange() /* game mode: the sight-setter ranges the target on the pointer's line (the sight rings piece) */;
    const v = STATION.view(),
      k = FM.on ? 1 : 1.5,
      trT = Math.atan2(Math.sin((v.yaw || 0) - viewYaw), Math.cos((v.yaw || 0) - viewYaw)),
      elT = Math.max(-0.1, Math.min(0.7, gunSE(GSPEC['5in25'], SGUN.rng * 0.9144) + viewPitch * 0.25)),
      dtr = Math.atan2(Math.sin(trT - SGUN.tr), Math.cos(trT - SGUN.tr));
    SGUN.tr += Math.max(-0.175 * k * h, Math.min(0.175 * k * h, dtr));
    SGUN.el += Math.max(-0.14 * k * h, Math.min(0.14 * k * h, elT - SGUN.el));
  }
  for (let i = SGUN.shells.length - 1; i >= 0; i--) {
    const s = SGUN.shells[i];
    s.t += h;
    BAL.step(s.p, s.v, GSPEC['5in25'].k, h);
    s.o.position.copy(s.p);
    if (s.p.y > OCEAN.Y && s.t < 60) continue;
    SGUN.shells.splice(i, 1);
    scene.remove(s.o);
    let hit = null;
    for (const q of T) {
      if (q.dead || q.type !== 'ship' || Math.hypot(q.c.x - s.p.x, q.c.z - s.p.z) > 120) continue;
      const len = q.hullL || q.r * 3,
        yw = q.m.rotation.y,
        dx = s.p.x - q.c.x,
        dz = s.p.z - q.c.z,
        al = dx * Math.cos(yw) - dz * Math.sin(yw),
        ac = dx * Math.sin(yw) + dz * Math.cos(yw);
      if (Math.abs(al) < len / 2 + 2 && Math.abs(ac) < Math.max(3, len / 8) + (FM.on ? 0 : 1.5)) hit = q /* game mode: a near miss alongside counts */;
    }
    if (hit) {
      hit.hp -= 14;
      SGUN.hits++;
      gunBurst(s.p.clone().setY(OCEAN.Y + 2), GSPEC['5in25'], false);
      if (hit.hp <= 0 && !hit.dead) killT(hit), subSunk(hit), subSay('SHE IS GOING DOWN', 'GUN CAPTAIN');
      else note('A HIT');
    } else gunSplash(s.p, GSPEC['5in25']);
  }
}
/* her guns' mounts: each frame turned to where their guns lie, the crewman the player stands in for hidden while he is there */
function subGunsPose() {
  if (!SUB.gm) return;
  const at = camMode == 1 && !orbitOn && !PHOTO.on && !ROAM.on && STATION.stn === 8 ? STATION.view().gm : null;
  const lay = { '5in25': [SGUN.tr, SGUN.el], '40s': [SAA.G[0].tr, SAA.G[0].el], 20: [SAA.G[1].tr, SAA.G[1].el] };
  for (const id in SUB.gm) {
    const g = SUB.gm[id],
      [tr, el] = lay[id];
    g.tr.rotation.y = tr - g.d.ry0;
    g.el.rotation.z = el;
    g.pm.visible = at !== id;
  }
  SUB.s.m.updateMatrixWorld(true);
}
/* a gun's muzzle (world), and the player's eye at it */
const subMuzzle = (id) => (subGunsPose(), SUB.gm[id].el.localToWorld(new THREE.Vector3(...SUB.gm[id].d.muzzles[0])));
function subGunEye(id, P) {
  subGunsPose();
  const g = SUB.gm[id];
  return (g.d.eyeEl ? g.el : g.tr).localToWorld(P.set(...g.d.eye));
}
function subGunPanel(g) {
  g.textAlign = 'left';
  g.font = '14px sans-serif';
  g.fillStyle = '#d8d4c4';
  const L = [
    subUnder() || SUBP.d > 1 ? 'SHE IS DOWN: THE GUN IS UNDER WATER' : SGUN.man < 1 ? 'THE GUN CREW IS COMING UP (' + Math.round((1 - SGUN.man) * 25) + ' s)' : 'GUN MANNED',
    'Range set ' + Math.round(SGUN.rng) + ' yd (PgUp / PgDn) · elevation ' + ((gunSE(GSPEC['5in25'], SGUN.rng * 0.9144) * 180) / Math.PI).toFixed(1) + '°',
    'Train: Q / E or drag · F or Space fires',
    SGUN.ammo + ' rounds left · ' + SGUN.fired + ' fired, ' + SGUN.hits + ' hits',
  ];
  L.forEach((l, i) => g.fillText(l, 16, 30 + i * 22));
}
function radioPanel(g) {
  g.textAlign = 'left';
  g.font = '12px sans-serif';
  g.fillStyle = '#c9a35a';
  g.fillText('RADIO: THE FOX AND HER OWN · SPACE SENDS A CONTACT REPORT ON THE TDC\'S TARGET', 14, 20);
  g.fillStyle = '#d8d4c4';
  const lines = [];
  for (const [t, m] of SRAD.msgs) {
    const words = (t + '  ' + m).split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).length > 92) lines.push(cur), (cur = '   ');
      cur += (cur.trim() ? ' ' : '') + w;
    }
    lines.push(cur);
  }
  (lines.length ? lines : ['No traffic.']).slice(0, 9).forEach((l, i) => g.fillText(l, 14, 42 + i * 16));
}
function subContactReport() {
  const tr = tdcTrack(),
    s = TDC.tgt;
  if (!tr || !s) return note('NOTHING TO REPORT: NO TARGET ON THE TDC');
  const n = SHIPPING.L.filter((q) => !q.esc && q.t && !q.t.dead && Math.hypot(q.m.position.x - s.m.position.x, q.m.position.z - s.m.position.z) < 4000).length,
    e = SHIPPING.L.filter((q) => q.esc && q.t && !q.t.dead && Math.hypot(q.m.position.x - s.m.position.x, q.m.position.z - s.m.position.z) < 5000).length;
  const msg = 'RONCADOR TO COMSUBPAC: CONVOY ' + n + ' MARUS ' + e + ' ESCORTS, COURSE ' + pad3(tr.crs) + ', SPEED ' + Math.round(tr.kn) + ', ' + Math.round(tr.r / 1852) + ' MILES BEARING ' + pad3(tr.b) + ' FROM ME';
  subRadio(msg);
  subSay('CONTACT REPORT SENT', 'RADIO');
  if (typeof subLog === 'function') subLog('Contact report sent.');
  SASW.df = SUBP.t;
}
/* the gun mission's picket boats */
SUB_MIS.push(['gun', 'Gun action: the picket line', 'Surfaced by day near three enemy picket boats (armed trawlers on a patrol line). Battle surface: man the 5"/25 (station 8) and sink them. The pickets will call a Betty: dive, or fight it with the 40 mm and 20 mm (8 again).', 8]);
function subGunMission() {
  const [x, z] = subOpenSea();
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = 0;
  q.setFromAxisAngle(SUB.YAX, 0);
  Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, bell: 4, crs: 0 });
  for (let i = 0; i < 3; i++) {
    const r = (3000 + i * 900) * 0.9144,
      b = ((-30 + i * 35) * Math.PI) / 180;
    const s = SHIPPING.make('jp-tug', { x: x + Math.sin(b) * r, z: z - Math.cos(b) * r, yw: Math.PI * (0.3 + i * 0.4), v: 5 * SUBP.KN, kind: 'cargo', name: 'PICKET', zig: 'A' });
    s.len = 30;
  }
  subSay('THREE PICKET BOATS IN SIGHT. BATTLE SURFACE! GUN CREW TO THE DECK GUN', 'CAPTAIN');
  SUBM.planeT = 420 /* the pickets have called for help: a Betty comes in about seven minutes */;
}
