/* =====================================================================================================================
   THE ATTACK STATIONS (R2): 2 the conning tower (the periscope's eyepiece; again: the conning tower itself), 3 the Torpedo Data
   Computer, 7 the torpedo rooms (forward; again: aft); the periscope's eyepiece drawn over the view; the TDC's and the tubes'
   panels; the missions; and time compression (Home faster, End back to normal; it drops back by itself near a contact).
   ===================================================================================================================== */
{
  const F = SUBIN.F,
    CTD = SUBIN.CTD,
    DECK = SUBIN.DECK;
  SUBIN.STN[2] = [
    { name: 'PERISCOPE (No. 2, THE ATTACK SCOPE)', scope: true, e: [10.4, 15.85, 0], yaw: 0, pitch: 0 },
    { name: 'CONNING TOWER', e: [F(190.6), CTD + 1.62, -0.55], yaw: -0.4, pitch: -0.12, inside: true, fov: 78, panel: 'ct' },
  ];
  SUBIN.STN[3] = [{ name: 'TORPEDO DATA COMPUTER', e: [F(185.2), CTD + 1.6, -0.55], yaw: -Math.PI / 2, pitch: -0.42, inside: true, fov: 72, panel: 'tdc' }];
  SUBIN.STN[7] = [
    { name: 'FORWARD TORPEDO ROOM', e: [F(262), DECK + 1.62, 0], yaw: 0, pitch: -0.05, inside: true, fov: 75, panel: 'tubes' },
    { name: 'AFTER TORPEDO ROOM', e: [F(29), DECK + 1.62, 0], yaw: Math.PI, pitch: -0.05, inside: true, fov: 75, panel: 'tubes' },
  ];
}
const atScope = () => camMode == 1 && !orbitOn && !PHOTO.on && !ROAM.on && STATION.stn === 2 && STATION.sub === 0;
/* the keys that mean something at one station only (before the bindings; true: taken) */
function subKeyStation(e) {
  if (camMode != 1 || e.repeat) return false;
  /* a drill running (or its debrief up): its keys first (T is the planes here: the drills are picked from the Training tab) */
  if ((DRILL.on || DRILL.deb) && e.code !== 'KeyT' && drillKey(e.code, e.repeat)) return e.preventDefault(), true;
  const s = STATION.stn,
    c = e.code;
  if (s === 2 || s === 3) {
    if (c === 'KeyF') return tdcFire(), true;
  }
  if (s === 8 && STATION.sub > 0 && (c === 'KeyF' || c === 'Space')) return (SAA.trig = true), true /* the 40 mm, the 20 mm: held */;
  if (s === 8) {
    if (c === 'KeyF' || c === 'Space') return subGunFire(), true;
    if (c === 'PageUp' || c === 'PageDown') return (SGUN.rng = Math.max(200, Math.min(14000, SGUN.rng + (c === 'PageUp' ? 200 : -200)))), true;
  }
  if (s === 7 && STATION.sub === 1 && SMINE.on && c === 'KeyF') return smineLay(), true;
  if (s === 1 && c === 'Space' && SUBM.id === 'landing') return slpKey(), true;
  if (s === 9 && c === 'Space') return subContactReport(), true;
  if (s === 4) {
    if (c === 'Space') return sndMark(STATION.sub === 1), true;
    if (c === 'KeyR' && STATION.sub === 0) return sndPing(), true;
  }
  if (s === 2) {
    if (c === 'KeyR') return scopeUpDown(), true;
    if (c === 'KeyL') return (SCOPE.hi = !SCOPE.hi), note(SCOPE.hi ? 'HIGH POWER (6x)' : 'LOW POWER (1.5x)'), true;
    if (c === 'Space') return (SREC.on ? srecPhoto() : scopeMark()), true /* in the reconnaissance mission: a photograph */;
  }
  if (s === 3) {
    const e2 = TDC.est;
    if (c === 'KeyJ') return (TDC.auto = !TDC.auto), subSay(TDC.auto ? 'THE OPERATOR WORKS THE PROBLEM' : 'YOU HAVE THE TDC: [ ] SPEED, ; \' COURSE, , . RANGE', 'TDC'), true;
    if (c === 'Backspace') return (STUBE.salvo = (STUBE.salvo % 6) + 1), note('SALVO: ' + STUBE.salvo + ' TORPEDOES'), true;
    if (!e2) return false;
    const sp = Math.hypot(e2.vx, e2.vz),
      cr = Math.atan2(-e2.vz, e2.vx);
    const set = (s2, c2) => ((e2.vx = Math.cos(c2) * s2), (e2.vz = -Math.sin(c2) * s2), (TDC.auto = false));
    if (c === 'BracketRight') return set(sp + 0.5 * SUBP.KN, cr), true;
    if (c === 'BracketLeft') return set(Math.max(0, sp - 0.5 * SUBP.KN), cr), true;
    if (c === 'Quote') return set(sp, cr - (2 * Math.PI) / 180), true;
    if (c === 'Semicolon') return set(sp, cr + (2 * Math.PI) / 180), true;
    if (c === 'Period' || c === 'Comma') {
      const dx = e2.x - pos.x,
        dz = e2.z - pos.z,
        r = Math.hypot(dx, dz),
        k = (r + (c === 'Period' ? 45.7 : -45.7)) / r;
      e2.x = pos.x + dx * k;
      e2.z = pos.z + dz * k;
      TDC.auto = false;
      return true;
    }
  }
  return false;
}
/* the periscope's eyepiece over the view: the circle, the cross-wires and the bearing scale; under water or down: dark */
function scopeOverlay() {
  let c = document.getElementById('scopeOv');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'scopeOv';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';
    document.body.appendChild(c);
  }
  const on = atScope() && started && !paused;
  c.style.display = on ? '' : 'none';
  if (!on) return;
  const W = (c.width = innerWidth),
    H = (c.height = innerHeight),
    g = c.getContext('2d'),
    R = Math.min(W, H) * 0.44,
    cx = W / 2,
    cy = H / 2;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  if (!scopeDry()) {
    const grd = g.createRadialGradient(cx, cy, 10, cx, cy, R);
    grd.addColorStop(0, SCOPE.up > 0.95 ? '#1d4a52' : '#050505');
    grd.addColorStop(1, '#020607');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.fill();
    g.fillStyle = '#9ab';
    g.font = '16px sans-serif';
    g.textAlign = 'center';
    g.fillText(SCOPE.up < 0.95 ? (SCOPE.want ? 'RAISING...' : 'SCOPE DOWN (R RAISES IT)') : 'THE HEAD IS UNDER WATER', cx, cy);
  }
  /* the cross-wires and the bearing scale (relative, every 5 deg in the field) */
  g.strokeStyle = 'rgba(10,10,10,.85)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - R, cy);
  g.lineTo(cx + R, cy);
  g.moveTo(cx, cy - R);
  g.lineTo(cx, cy + R);
  g.stroke();
  const fov = cam.fov,
    hf = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (W / H)) * 180) / Math.PI,
    pxd = W / hf,
    rel = (viewYaw * 180) / Math.PI,
    step = SCOPE.hi ? 1 : 5;
  g.fillStyle = 'rgba(10,10,10,.9)';
  g.font = '12px sans-serif';
  g.textAlign = 'center';
  for (let a = Math.ceil((rel - hf / 2) / step) * step; a <= rel + hf / 2; a += step) {
    const x = cx + (a - rel) * pxd;
    if (Math.abs(x - cx) > R * 0.95) continue;
    const big = a % (step * 2) === 0;
    g.beginPath();
    g.moveTo(x, cy - (big ? 10 : 5));
    g.lineTo(x, cy + (big ? 10 : 5));
    g.stroke();
    if (big) g.fillText(String(((Math.round(a) % 360) + 360) % 360), x, cy - 14);
  }
  /* the readings under the circle */
  g.fillStyle = '#d8d4c4';
  g.font = '14px sans-serif';
  const tr = tdcTrack();
  g.fillText('TRUE ' + scopeBrg().toFixed(1) + '  RELATIVE ' + ((((rel % 360) + 540) % 360) - 180).toFixed(1) + '  ' + (SCOPE.hi ? 'HIGH POWER 6x' : 'LOW POWER 1.5x') + (SCOPE.exp > 0 ? '  UP ' + Math.round(SCOPE.exp) + ' s' : ''), cx, cy + R + 22);
  if (SCOPE.last) g.fillText(SCOPE.last, cx, cy + R + 42);
  if (tr) g.fillText('TDC: TARGET ' + pad3(tr.crs) + ' AT ' + tr.kn.toFixed(1) + ' KN, RANGE ' + Math.round(tr.r / 0.9144) + ' YD, ANGLE ON THE BOW ' + Math.abs(Math.round(tr.aob)) + (tr.aob >= 0 ? ' STARBOARD' : ' PORT') + (TDC.ok ? ' - CHECKS' : ''), cx, cy - R - 12);
}
/* the attack panels: the TDC (3), the conning tower's summary (2), the tubes (7) */
function subPanelAtt(kind, g, dial) {
  if (kind === 'sound' || kind === 'radar') return sndPanel(kind, g);
  if (kind === 'gun') return subGunPanel(g);
  if (kind === 'aa') return saaPanel(g);
  if (kind === 'tubes' && SMINE.on && STATION.sub === 1) return sminePanel(g);
  if (kind === 'radio') return radioPanel(g);
  const tr = tdcTrack(),
    E = TDC.est ? tdcEnd() : null;
  g.textAlign = 'left';
  g.font = '13px sans-serif';
  g.fillStyle = '#d8d4c4';
  if (kind === 'tdc' || kind === 'ct') {
    g.fillText('POSITION KEEPER', 16, 20);
    const lines = tr
      ? ['Target course ' + pad3(tr.crs) + '   speed ' + tr.kn.toFixed(1) + ' kn', 'Range ' + Math.round(tr.r / 0.9144) + ' yd   generated bearing ' + tr.b.toFixed(1), 'Angle on the bow ' + Math.abs(Math.round(tr.aob)) + (tr.aob >= 0 ? ' starboard' : ' port') + '   length ' + Math.round(TDC.len) + ' m', TDC.chk ? 'Last check: bearing ' + TDC.chk.db.toFixed(1) + ' deg' + (TDC.chk.dr !== null ? ', range ' + Math.round(TDC.chk.dr * 100) + '%' : '') : 'No check yet', TDC.ok ? 'THE SOLUTION CHECKS' : 'NOT YET A SOLUTION']
      : ['No target: mark one at the periscope (2, Space)'];
    lines.forEach((l, i) => g.fillText(l, 16, 42 + i * 19));
    g.fillText('ANGLE SOLVER', 330, 20);
    const sl = E ? [(E.end > 0 ? 'Bow' : 'Stern') + ' tubes, ' + TORPS[E.ty].name, 'Gyro angle ' + Math.round(E.s.gyro) + ' deg', 'Track ' + Math.round(E.s.track) + ' deg   run ' + Math.round(E.s.run / 0.9144) + ' yd', E.s.ok ? 'WITHIN THE TORPEDO\'S RUN' : 'BEYOND ITS RUN'] : ['No solution'];
    sl.forEach((l, i) => g.fillText(l, 330, 42 + i * 19));
    g.fillText('Salvo ' + STUBE.salvo + ' (Backspace at 3) · ' + (TDC.auto ? 'operator works it (J)' : 'YOU set it (J)'), 330, 128);
  }
  if (kind === 'tubes' || kind === 'tdc' || kind === 'ct') {
    /* the firing panel: the ten tubes' lamps */
    for (let i = 0; i < 10; i++) {
      const t = STUBE.T[i],
        x = 20 + i * 59,
        y = kind === 'tubes' ? 30 : 150;
      g.fillStyle = t.st === 'ready' ? '#38b050' : t.st === 'loading' ? '#c8a030' : '#3a3a3a';
      g.fillRect(x, y, 48, 22);
      g.fillStyle = '#eee';
      g.textAlign = 'center';
      g.fillText(i + 1 + ' ' + (t.st === 'empty' ? '-' : TORPS[t.ty].name.replace('Mk ', '')), x + 24, y + 16);
      if (kind === 'tubes' && t.st === 'loading') g.fillText(Math.ceil(t.t / 60) + ' min', x + 24, y + 40);
    }
    g.textAlign = 'left';
    if (kind === 'tubes') {
      g.fillStyle = '#d8d4c4';
      g.fillText('Forward racks: ' + STUBE.rack.f.length + ' (' + STUBE.rack.f.filter((x) => x === 'mk18').length + ' Mk 18)   After racks: ' + STUBE.rack.a.length, 20, 90);
      g.fillText('Fired ' + STUBE.fired + ', hits ' + STUBE.hits + (STUBE.log[0] ? ' · ' + STUBE.log[0] : ''), 20, 112);
      g.fillText('The torpedomen reload by themselves (' + (FM.on ? '7' : '3.5') + ' minutes a tube); depth set by the target', 20, 134);
    }
  }
}
/* time compression: Home faster (x2 to x16), End normal; back to normal near a contact or with torpedoes running */
function subTC(k) {
  SUBP.tc = k > 0 ? Math.min(16, (SUBP.tc || 1) * 2) : 1;
  note('TIME ' + SUBP.tc + 'x');
}
function subTCguard() {
  if ((SUBP.tc || 1) === 1) return;
  const near = SHIPPING.L.some((s) => s.t && !s.t.dead && Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z) < 6000);
  if (near || STUBE.RUN.length || STUBE.queue.length) (SUBP.tc = 1), note('TIME 1x: A CONTACT');
}
/* ---- the missions ---- */
const SUBM = { id: 'free', done: false, t: 0 };
const SUB_MIS = [
  ['free', 'Free Play: Submarine Base Lockwood', 'Alongside the tender in the lagoon. Take her out through the pass, dive, practise. No enemy.', 1],
  ['patrol', 'War patrol', 'The main game. From alongside Sperry: out through the pass (answer the challenge, J), across to the patrol area on the enemy\'s side (the deepest water, west-south-west), where the Fox reports convoys as they come. Attack, evade, and bring her home alongside the tender for the patrol report and the refit. Time compression: Home / End.', 1],
  ['lone', 'Attack 1: The lone maru', 'At periscope depth on the enemy\'s side of the strait: a Type 2A cargo ship, alone and on a steady course at 9 knots, 7,000 yards off. Approach, mark, fire a spread by the book.', 2],
  ['zig', 'Attack 2: The zigzagging maru', 'A Type 2A by day, zigzagging on plan B about her base course. The TDC can only follow her between the legs: mark often.', 2],
];
/* the deepest open water in the world for 8 km round (the strait's sea is mostly 20 to 60 m deep: a fleet boat works close over the
   bottom here, as the boats did in the Yellow Sea and off the China coast); found once, from a 4 km grid */
function subOpenSea() {
  if (SUBM.sea) return SUBM.sea;
  /* the Kamome Trench (the world's, 2026-12-08): its middle, in the open sea of the north, 250 m of water under her */
  if (typeof TRENCH !== 'undefined') return (SUBM.sea = TRENCH.P[2].slice());
  let best = null,
    bs = -1;
  for (let x = -60000; x <= 60000; x += 4000)
    for (let z = -60000; z <= 60000; z += 4000) {
      if (Math.hypot(x, z) < 15000) continue /* clear of the home island's shores */;
      let mn = OCEAN.depthAt(x, z);
      for (let a = 0; a < 6.28 && mn > bs; a += 0.785) for (const r of [4000, 8000]) mn = Math.min(mn, OCEAN.depthAt(x + Math.cos(a) * r, z + Math.sin(a) * r));
      if (mn > bs) (bs = mn), (best = [x, z]);
    }
  return (SUBM.sea = best || [45000, -12000]);
}
function subMission(id) {
  SUBM.id = id;
  SUBM.done = false;
  SUBM.t = 0;
  SUBM.planeT = 0;
  SUBB.moored = id === 'free' || id === 'patrol';
  if (id === 'free') return;
  if (id === 'patrol') {
    SUBB.area = subOpenSea();
    SUBB.foxT = 300;
    const brg = brgOf(SUBB.area[0] - pos.x, SUBB.area[1] - pos.z),
      nm = Math.round(Math.hypot(SUBB.area[0] - pos.x, SUBB.area[1] - pos.z) / 1852);
    const oo = 'OPERATION ORDER: PATROL AREA ' + nm + ' MILES BEARING ' + pad3(brg) + ' FROM LOCKWOOD, 10 MILES ROUND. ATTACK ALL ENEMY SHIPPING. RETURN WHEN YOUR TORPEDOES ARE GONE.';
    subRadio(oo);
    subLog('Operation order received: patrol area ' + nm + ' miles bearing ' + pad3(brg) + '.');
    return subSay(oo, 'CAPTAIN');
  }
  if (id === 'gun') return subGunMission();
  if (id === 'mines') return smineMission();
  if (id === 'wolf') return swpMission();
  if (id === 'lifeguard') return slgMission();
  if (id === 'recon') return srecMission();
  if (id === 'landing') return slpMission();
  if (id === 'hunt') return shuntMission();
  if (id === 'convoy' || id === 'night' || id === 'hold') return subConvoyMission(id);
  const [x, z] = subOpenSea();
  /* the boat at periscope depth, heading north; the maru crossing ahead from the west, 7,000 yd off, 50 deg on the starboard bow */
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = 0;
  q.setFromAxisAngle(SUB.YAX, 0);
  Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: 60, bell: 4, u: 2 * SUBP.KN, crs: 0, trim: 0 });
  const r = 7000 * 0.9144,
    b = (40 * Math.PI) / 180,
    sx = x + Math.sin(b) * r,
    sz = z - Math.cos(b) * r,
    yw = Math.PI * 0.97 /* heading west-ish across her bow */;
  SHIPPING.make('jp-type2a', { x: sx, z: sz, yw, v: 9 * SUBP.KN, kind: 'cargo', name: 'MARU', zig: id === 'zig' ? 'B' : 'none' });
  SCOPE.want = 0;
  subSay('A SHIP BEARING ' + Math.round(subHdgDeg() + 40) + '. BATTLE STATIONS TORPEDO', 'OOD');
}
/* a mission's debrief: its grade and what it was graded on, in a box until closed (the drills' verdicts: 85 excellent, 60 satisfactory) */
function subDebrief(title, score, lines) {
  score = Math.max(0, Math.min(100, Math.round(score)));
  const v = score >= 85 ? 'EXCELLENT' : score >= 60 ? 'SATISFACTORY' : 'UNSATISFACTORY';
  let el = document.getElementById('subDeb');
  if (!el) {
    el = document.createElement('div');
    el.id = 'subDeb';
    el.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);width:min(560px,92vw);background:rgba(14,20,26,.94);color:#d8d4c4;border:1px solid #c9a35a;border-radius:8px;padding:14px 18px;z-index:12;font:14px/1.5 sans-serif';
    document.body.appendChild(el);
  }
  el.innerHTML = '<b style="color:#c9a35a;letter-spacing:.06em">' + title.toUpperCase() + ': ' + v + ' (' + score + ')</b><br>' + lines.join('<br>') + '<div style="margin-top:8px;text-align:right"><button>Close</button></div>';
  el.style.display = '';
  el.querySelector('button').onclick = () => (el.style.display = 'none');
  note(title.toUpperCase() + ': ' + v + ' (' + score + ')');
  SUBM.deb = { title, score, v, lines };
}
function subMissionTick(dt) {
  if (SUBM.id === 'free' || SUBM.done) return;
  SUBM.t += dt;
  if (SUBM.id === 'patrol') return;
  if (SUBM.planeT > 0 && (SUBM.planeT -= dt) <= 0) airMake(pos.x, pos.z, 6000, pos.x - 25000, pos.z);
  if (SUBM.id === 'mines') return smineTick();
  if (SUBM.id === 'wolf') return swpTick(dt);
  if (SUBM.id === 'lifeguard') return slgTick(dt);
  if (SUBM.id === 'recon') return srecTick();
  if (SUBM.id === 'landing') return slpTick(dt);
  if (SUBM.id === 'hunt') return shuntTick(dt);
  if (SUBM.id !== 'lone' && SUBM.id !== 'zig' && SUBM.id !== 'gun') return subConvoyTick(dt);
  const live = SHIPPING.L.filter((s) => s.t && !s.t.dead);
  if (!live.length) {
    SUBM.done = true;
    note('MISSION COMPLETE: SHE IS SUNK. ' + STUBE.fired + ' TORPEDOES FIRED, ' + STUBE.hits + ' HITS; THE SCOPE WAS UP ' + Math.round(SCOPE.total) + ' s');
  }
}
SIMS.add({
  id: 'ss301',
  missions: SUB_MIS,
  missionPick: (it) => {
    if (it[0].startsWith('drill:')) {
      /* a training drill: free play out in the exercise area, then the drill at its station */
      reset();
      paused = false;
      subMission('free');
      camMode = 1;
      return drillStart(it[0].slice(6));
    }
    reset();
    paused = false;
    subMission(it[0]);
    subPose();
    camMode = 0;
    if (it[3]) STATION.take(it[3]);
    note(it[1].toUpperCase());
  },
  keyStation: (e) => subKeyStation(e),
  subsOn: () => SUBM.id === 'hunt' || (typeof ENEMY !== 'undefined' && ENEMY.has('subs')) /* I-58: out for her hunt, or by the Enemy setting */,
  live: (dt) => (SHIPPING.step(dt * (SUBP.tc || 1)), subMissionTick(dt * (SUBP.tc || 1)), subTCguard()),
  resetBegin: () => {
    tubesReset();
    SHIPPING.clear();
    subAswReset();
    subGunReset();
    saaReset();
    smineReset();
    swpReset();
    slgReset();
    srecReset();
    slpReset();
    shuntReset();
    if (document.getElementById('subDeb')) document.getElementById('subDeb').style.display = 'none';
    SUBM.deb = null;
    airReset();
    Object.assign(SUBB, { moored: false, chal: 0, chalOK: false, held: false, log: [], sunk: [], area: null, foxT: 0, patrolT: 0 });
    if (SUBB.refit) subRefit(false);
    SUBM.id = 'free';
    SUBP.tc = 1;
    if (SUBM.wx0) (WX.time = SUBM.wx0), (SUBM.wx0 = null), WX.apply() /* the night mission's dark, given back */;
  },
  shake: () => SUBP.shake || 0,
});
