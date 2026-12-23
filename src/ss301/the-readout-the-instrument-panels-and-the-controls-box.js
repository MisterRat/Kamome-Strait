/* =====================================================================================================================
   RONCADOR'S READOUT, HER STATIONS' INSTRUMENT PANELS AND HER CONTROLS BOX
   The readout (the top-left box, as every simulator keeps its own there): course, speed, the bell, the depth and the ordered depth,
   the dive's state, the battery, the air. The panel (bottom centre) at an inside station shows that station's instruments with the
   real values: the diving station's two depth gauges (0-165 ft and 0-600 ft, as NAVPERS 16160 ch. 18 lists them), the bubble, the
   planes' angles and the Christmas tree (the hull openings: a straight green board when she is rigged for dive); maneuvering's
   telegraph repeater, the battery's charge and the engines. The controls box (H) shows only what the player needs where he is.
   ===================================================================================================================== */
const STN_DEF = { name: '', e: [0, 7, 0] };
const SUBH = { ctx: '', once: {} };
/* a key's action at most every quarter second (the bells: one press, one bell, whatever the key's repeat) */
function subOnce(k) {
  const t = performance.now();
  if (t - (SUBH.once[k] || 0) < 250) return false;
  SUBH.once[k] = t;
  return true;
}
/* the held keys each physics sub-step: A / D move the ordered course (6 deg a second); R / F the planes when the player has them */
function subInput(h) {
  const tu = swalkFeet() ? 0 : kb('rollR') - kb('rollL') /* on foot, A / D are his */;
  if (tu) SUBP.crs = (((SUBP.crs + tu * 6 * h) % 360) + 360) % 360;
  if (camMode == 1 && STATION.stn === 8) {
    const tr = kb('sTrR') - kb('sTrL');
    if (tr) (viewYaw += (tr * 25 * h * Math.PI) / 180), (viewHold = true);
  }
  if (camMode == 1 && STATION.stn === 4) {
    const tr = kb('sTrR') - kb('sTrL');
    if (tr) SNR.brg = (SNR.brg + tr * 30 * h + 360) % 360;
  }
  if (atScope()) {
    const tr = kb('sTrR') - kb('sTrL');
    if (tr) (viewYaw += (tr * (SCOPE.hi ? 8 : 30) * h * Math.PI) / 180), (viewHold = true) /* the scope stays where it is trained */;
  }
  if (SUBP.manual) {
    const pl = kb('rise') - kb('sink');
    if (pl) {
      SUBP.stern = Math.max(-1, Math.min(1, SUBP.stern + pl * h * 0.6));
      if (SUBP.bowOut) SUBP.bow = Math.max(-1, Math.min(1, SUBP.bow + pl * h * 0.6));
    }
  }
}
/* lost: crushed below her collapse depth; the restart (Enter) brings her back */
function subLost() {
  if (SUBP.lost && SUB.s && !SUB.s.sinking) {
    SUBS.sink(SUB.s);
    note((SUBP.lost === 'flooded' ? 'SHE IS FLOODING FASTER THAN THE PUMPS CAN HOLD: ' : 'HULL COLLAPSED AT ' + Math.round(subKeel()) + ' FEET: ') + 'THE BOAT IS LOST. ENTER RESTARTS');
  }
}
const subDeg = (r) => Math.round((r * 180) / Math.PI);
const pad3 = (n) => String(Math.round(n) % 360).padStart(3, '0');
function subHud() {
  const r = $$('hud');
  if (!r || !started || PHOTO.on) return;
  const P = SUBP,
    kn = P.u / SUBP.KN,
    st = { surf: P.lpBlow ? 'SURFACED (BLOWER ON)' : 'SURFACED', dive: 'DIVING', sub: 'SUBMERGED', surfacing: 'SURFACING' }[P.state],
    keel = subKeel(),
    deep = keel > SUBP.TEST ? ' <b style="color:#ff6050">PAST TEST DEPTH</b>' : '';
  setHTML(
    r,
    '<b style="color:var(--acc)">' + (camMode == 1 && STATION.view() ? STATION.view().name : 'USS RONCADOR (SS-301)') + '</b><br>' +
    'Course ' + pad3(subHdgDeg()) + ' (ordered ' + pad3(P.crs) + ') &middot; ' + kn.toFixed(1) + ' kn<br>' +
    'Bell: ' + SUBP.BELLS[P.bell][0] + '<br>' +
    st + ' &middot; depth ' + Math.round(keel) + ' ft' + (P.dOrd ? ' (ordered ' + P.dOrd + ')' : '') + deep + '<br>' +
    'Angle ' + (subDeg(P.pitch) > 0 ? 'up ' : subDeg(P.pitch) < 0 ? 'down ' : '') + Math.abs(subDeg(P.pitch)) + '&deg; &middot; planes: ' + (P.manual ? 'YOU' : 'diving officer') + (P.vents ? ' &middot; <b>VENTS OPEN</b>' : '') + '<br>' +
    'Battery ' + Math.round(P.bat * 100) + '% &middot; air ' + Math.round(P.air) + ' psi &middot; CO<sub>2</sub> ' + P.co2.toFixed(1) + '%<br>' +
    (subUnder() ? 'Engines stopped (on the battery)' : 'Engines: ' + (4 - P.split) + ' propulsion' + (P.split ? ', ' + P.split + ' charging' : '')) +
    (P.rig ? '<br>Rigged for depth charge, silent running' : P.rigT > 0 ? '<br>Rigging...' : '') +
    (DMGI.leak > 0 ? '<br><b style="color:#ff6050">LEAK</b> (' + Math.ceil(DMGI.leak / 60) + ' min)' : '') +
    (DMGI.planes > 0 ? '<br><b style="color:#ff6050">STERN PLANES JAMMED</b>' : '') +
    (DMGI.motor > 0 ? '<br><b style="color:#ff6050">A MOTOR OFF THE LINE</b>' : '') +
    (P.aground ? '<br><b style="color:#ff6050">AGROUND</b>' : '') +
    (P.dmg > 0.01 ? '<br>Hull damage ' + Math.round(P.dmg * 100) + '%' : ''),
  );
}
/* ---- the station's panel: a canvas at the bottom centre ---- */
function subPanel() {
  let c = document.getElementById('subPan');
  if (!c) {
    c = document.createElement('canvas');
    c.id = 'subPan';
    c.width = 620;
    c.height = 190;
    c.style.cssText = 'position:fixed;right:12px;bottom:10px;width:min(620px,60vw);pointer-events:none;z-index:6;display:none;border-radius:8px';
    document.body.appendChild(c);
  }
  const v = camMode == 1 && !orbitOn && !PHOTO.on && !ROAM.on && !paused && started ? STATION.view() : null,
    kind = v && v.panel;
  c.style.display = kind ? '' : 'none';
  if (!kind) return;
  const g = c.getContext('2d'),
    P = SUBP;
  g.clearRect(0, 0, 620, 190);
  g.fillStyle = 'rgba(12,16,14,.86)';
  g.fillRect(0, 0, 620, 190);
  g.font = '12px sans-serif';
  g.textAlign = 'center';
  /* a dial: value v on lo..hi over 300 deg, its label */
  const dial = (x, y, r, val, lo, hi, lab, ticks, red) => {
    g.fillStyle = '#e8e4d4';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.strokeStyle = '#b08a3c';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#222';
    g.lineWidth = 1;
    const ang = (t) => Math.PI * (0.5 + 1 / 6) + ((t - lo) / (hi - lo)) * Math.PI * (5 / 3);
    for (let k = 0; k <= ticks; k++) {
      const t = lo + ((hi - lo) * k) / ticks,
        a = ang(t);
      g.strokeStyle = red && t >= red ? '#b02a20' : '#222';
      g.beginPath();
      g.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
      g.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      g.stroke();
      if (k % 2 === 0) g.fillText(Math.round(t), x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66 + 4);
    }
    const a = ang(Math.max(lo, Math.min(hi, val)));
    g.strokeStyle = '#111';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
    g.stroke();
    g.fillStyle = '#d8d4c4';
    g.fillText(lab, x, y + r + 14);
  };
  if (kind === 'dive') {
    const keel = subKeel();
    dial(70, 82, 58, keel, 0, 165, 'DEPTH 0-165 FT', 11);
    dial(200, 82, 58, keel, 0, 600, 'DEPTH 0-600 FT', 12, SUBP.TEST);
    /* the bubble: a curved tube with the bubble at the angle (up angle: the bubble aft, to the left) */
    g.fillStyle = '#2b3530';
    g.fillRect(280, 30, 150, 34);
    g.fillStyle = '#e6e2b8';
    g.fillRect(284, 36, 142, 22);
    const bx = 355 - Math.max(-1, Math.min(1, P.pitch / 0.26)) * 66;
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(bx, 47, 9, 7, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#333';
    g.beginPath();
    g.moveTo(355, 36);
    g.lineTo(355, 58);
    g.stroke();
    g.fillStyle = '#d8d4c4';
    g.fillText('BUBBLE ' + (subDeg(P.pitch) >= 0 ? 'UP ' : 'DOWN ') + Math.abs(subDeg(P.pitch)) + '°', 355, 78);
    /* the planes' angle indicators */
    const plane = (x, val, lab) => {
      g.fillStyle = '#e8e4d4';
      g.fillRect(x - 32, 96, 64, 50);
      g.strokeStyle = '#111';
      g.lineWidth = 3;
      const a = -val * 0.6;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * 26, 121 - Math.sin(a) * 26);
      g.lineTo(x + Math.cos(a) * 26, 121 + Math.sin(a) * 26);
      g.stroke();
      g.fillStyle = '#d8d4c4';
      g.fillText(lab + (val > 0.05 ? ' RISE' : val < -0.05 ? ' DIVE' : ' ZERO'), x, 162);
    };
    g.font = '11px sans-serif';
    plane(318, P.bowOut ? P.bow : 0, P.bowOut ? 'BOW' : 'BOW IN');
    plane(400, P.stern, 'STERN');
    /* the Christmas tree: red is a hull opening open, green shut (the main induction, the hatches, the vents' state shown apart) */
    const open = !subUnder() && P.state === 'surf',
      lamps = 12;
    g.fillStyle = '#111';
    g.fillRect(450, 20, 150, 92);
    for (let i = 0; i < lamps; i++) {
      const isOpen = open && i < 4;
      g.fillStyle = isOpen ? '#e03828' : '#38d058';
      g.beginPath();
      g.arc(468 + (i % 6) * 23, 44 + Math.floor(i / 6) * 30, 7, 0, 7);
      g.fill();
    }
    g.fillStyle = '#d8d4c4';
    g.fillText(open ? 'HULL OPENINGS OPEN' : 'GREEN BOARD: ALL SHUT', 525, 106);
    g.fillText('VENTS ' + (P.vents ? 'OPEN' : 'SHUT'), 525, 128);
    g.fillText('NEGATIVE TANK ' + (P.neg > 0 ? 'FLOODED (HEAVY)' : 'BLOWN'), 525, 144);
    g.fillText('ORDERED ' + (P.dOrd ? P.dOrd + ' FT' : 'SURFACE'), 525, 160);
    g.font = '12px sans-serif';
    g.fillText(P.manual ? 'YOU HAVE THE PLANES: R RISE, F DIVE' : 'THE DIVING OFFICER HAS THE PLANES (T TAKES THEM)', 310, 184);
  } else if (kind !== 'eng') subPanelAtt(kind, g, dial);
  else if (kind === 'eng') {
    /* the telegraph repeater: the bells round a half dial */
    const bells = SUBP.BELLS;
    g.fillStyle = '#e8e4d4';
    g.beginPath();
    g.arc(110, 130, 95, Math.PI, 0);
    g.fill();
    for (let i = 0; i < bells.length; i++) {
      const a = Math.PI + ((i + 0.5) / bells.length) * Math.PI;
      g.save();
      g.translate(110 + Math.cos(a) * 70, 130 + Math.sin(a) * 70);
      g.rotate(a + Math.PI / 2);
      g.fillStyle = i === P.bell ? '#b02a20' : '#222';
      g.font = (i === P.bell ? 'bold ' : '') + '9px sans-serif';
      g.fillText(bells[i][0].replace('AHEAD ', '').replace('BACK ', 'B '), 0, 0);
      g.restore();
    }
    const a = Math.PI + ((P.bell + 0.5) / bells.length) * Math.PI;
    g.strokeStyle = '#111';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(110, 130);
    g.lineTo(110 + Math.cos(a) * 52, 130 + Math.sin(a) * 52);
    g.stroke();
    g.fillStyle = '#d8d4c4';
    g.fillText('TELEGRAPH: ' + bells[P.bell][0], 110, 160);
    g.fillText((P.u / SUBP.KN).toFixed(1) + ' KN', 110, 178);
    dial(285, 82, 58, P.bat * 100, 0, 100, 'BATTERY CHARGE %', 10);
    /* the four engines */
    for (let i = 0; i < 4; i++) {
      const x = 380 + i * 58,
        under = subUnder(),
        role = under ? 'STOPPED' : i < 4 - P.split ? 'PROPUL.' : 'CHARGE';
      g.fillStyle = under ? '#444' : role === 'CHARGE' ? '#3a7ab0' : '#3e8a4a';
      g.fillRect(x, 30, 50, 60);
      g.fillStyle = '#eee';
      g.fillText('No. ' + (i + 1), x + 25, 55);
      g.fillText(role, x + 25, 75);
    }
    g.fillStyle = '#d8d4c4';
    g.fillText(subUnder() ? 'SUBMERGED: THE MOTORS ON THE BATTERY' : 'B: ENGINES ON PROPULSION / ON CHARGE', 495, 115);
    g.fillText('CO2 ' + P.co2.toFixed(1) + '% · AIR ' + Math.round(P.air) + ' PSI', 495, 140);
  }
}
/* ---- the controls box (H) ---- */
function subHelpBox() {
  const v = camMode == 1 ? STATION.view() : null,
    c = !v ? 'chase' : STATION.stn === 0 ? 'walk' : STATION.stn === 5 ? 'dive' : STATION.stn === 6 ? 'eng' : STATION.stn === 2 ? (STATION.sub === 0 ? 'scope' : 'ct') : STATION.stn === 3 ? 'tdc' : STATION.stn === 7 ? 'tubes' : STATION.stn === 4 ? (STATION.sub ? 'radar' : 'sound') : STATION.stn === 8 ? (STATION.sub ? 'aa' : 'gun') : STATION.stn === 9 ? 'radio' : 'bridge',
    key = c + (FM.on ? 'h' : '');
  if (key === SUBH.ctx) return;
  SUBH.ctx = key;
  const kb = {
    walk: ['<b>W / S</b> walk &middot; <b>A / D</b> step aside &middot; <b>Shift</b> runs &middot; drag to look', 'You take the station when you reach it &middot; <b>1-9</b> walk to another &middot; the doors: you stoop &middot; the hatch to the bridge: surfaced only'],
    chase: ['<b>W / S</b> one bell ahead / astern &middot; <b>A / D</b> come left / right', '<b>Z</b> dive &middot; <b>X</b> surface &middot; <b>PgDn / PgUp</b> ordered depth &middot; <b>G</b> go deep', '<b>1-7</b> stations &middot; <b>Home / End</b> time faster / normal'],
    bridge: ['<b>W / S</b> bells &middot; <b>A / D</b> course &middot; <b>Z</b> dive (the bridge is cleared)' + (SUBM.id === 'landing' ? ' &middot; <b>Space</b> launch the boat' : ''), '<b>1</b> again: the lookout, the binoculars'],
    dive: ['<b>T</b> take the planes &middot; <b>R / F</b> rise / dive, held', '<b>PgDn / PgUp</b> ordered depth &middot; <b>V</b> vents &middot; <b>X</b> surface' + (FM.use('dive') ? ' &middot; Hardcore: open the vents yourself (V)' : '')],
    eng: ['<b>W / S</b> the bells &middot; <b>B</b> engines on propulsion / charge'],
    scope: ['<b>R</b> up / down scope &middot; <b>Q / E</b> or drag: train it &middot; <b>L</b> low / high power', (SREC.on ? '<b>Space</b> PHOTOGRAPH what is in the field' : '<b>Space</b> MARK (bearing, and range on a ship)') + ' &middot; <b>F</b> or a click: FIRE the salvo', '<b>2</b> again: the conning tower &middot; <b>3</b> the TDC'],
    ct: ['<b>F</b> or a click: fire &middot; <b>2</b> the periscope &middot; <b>3</b> the TDC &middot; <b>7</b> the torpedo rooms'],
    tdc: ['The TDC (Torpedo Data Computer) works out where to aim the torpedoes &middot; <b>J</b> you / the operator set it &middot; <b>[ ]</b> speed &middot; <b>; \'</b> course &middot; <b>, .</b> range', '<b>Backspace</b> salvo size &middot; <b>F</b> or a click: FIRE'],
    tubes: ['The torpedomen reload by themselves &middot; <b>7</b> again: the after room' + (typeof SMINE !== 'undefined' && SMINE.on ? ' &middot; there <b>F</b> lays a mine' : '')],
    sound: ['<b>Q / E</b> train &middot; <b>Space</b> or a click: sound bearing to the TDC &middot; <b>R</b> one ping (they hear it)', '<b>M</b> rig for depth charge (shut her up tight and quiet) &middot; <b>4</b> again: the radar'],
    gun: ['<b>Q / E</b> or drag: train &middot; <b>PgUp / PgDn</b> range &middot; <b>F / Space</b> or a click: fire &middot; <b>8</b> again: the 40 mm', 'Surfaced only; the crew takes 25 s to man the gun'],
    aa: ['Drag to aim: the gun follows your view &middot; <b>F / Space</b> or the left button (held) fires &middot; put a crossing plane on the ring for its speed &middot; <b>8</b> again: the next gun', 'Surfaced only; the crews take 15 s to come up'],
    radio: ['<b>Space</b> or a click: send a contact report on the TDC\'s target (the enemy hears it)'],
    radar: ['<b>Q / E</b> train &middot; <b>Space</b> range and bearing to the TDC (surfaced or at radar depth)'],
  }[c];
  const tail = '<b>' + kbText('camera') + '</b> ' + (camMode == 1 ? 'chase view' : 'to the station') + ' &middot; <b>' + kbText('pause') + '</b> menu';
  $$('hkBody').innerHTML = '<b style="color:var(--acc)">CONTROLS</b> (' + kbText('help') + ' hides)<br>' + [...kb, tail].join('<br>');
}
SIMS.add({
  id: 'ss301',
  kbDoc: [
    ['Conn', ['thrUp', 'thrDn', 'rollL', 'rollR'], 'the bells, and the ordered course the helmsman steers', 0],
    ['Dive and surface', ['dive', 'surface', 'deeper', 'shallower', 'goDeep'], 'the diving alarm takes her to the ordered depth (periscope depth, 60 ft, unless ordered)', 0],
    ['Stations', ['st1', 'st2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st8', 'st9'], 'press again for the next view', 0],
    ['On foot (Hardcore)', 'W / S walk &middot; A / D step aside &middot; Shift runs &middot; drag to look', 'a station key walks you there; you take it when you reach it', 0],
    ['Periscope (2)', 'R up / down scope &middot; Q / E (held) or drag: train it &middot; L low / high power &middot; Space MARK &middot; F FIRE', 'every second up is counted', 0],
    ['TDC (3)', 'J the operator / you &middot; [ ] target speed &middot; ; \' course &middot; , . range &middot; Backspace salvo size &middot; F FIRE', '', 0],
    ['Time', ['tcUp', 'tcDn'], 'back to normal by itself near a contact', 0],
    ['Sound and radar (4)', 'Q / E train &middot; Space the bearing (radar: and range) to the TDC &middot; R one ping (sound)', '4 again: the radar', 0],
    ['Depth charges', ['rig'], 'a minute to rig; she is quieter and the harm spreads less', 0],
    ['The deck gun (8)', 'Q / E or drag train &middot; PgUp / PgDn the range &middot; F or Space fires', 'surfaced only', 0],
    ['The 40 mm and 20 mm (8 again)', 'drag to aim (the gun follows the view) &middot; F or Space (held) fires &middot; the rings lead 100, 200, 300 kt', 'surfaced only', 0],
    ['Radio (9)', 'Space sends a contact report on the TDC\'s target', 'the enemy\'s direction finders hear it', 0],
    ['The pass', ['reply'], 'the signal station challenges her at the pass', 0],
    ['Diving station (5)', ['planes', 'rise', 'sink', 'vents'], 'the diving officer has the planes unless you take them', 0],
    ['Maneuvering (6)', ['split'], 'surfaced: the engines on propulsion or charging the battery', 0],
    ['Camera', ['camera', 'clear'], '', 0],
    ['Photo mode', ['photo'], '', 0],
    ['Mouse', 'chase: drag to circle, wheel to zoom &middot; station: drag to look round', '', 0],
    ['Words used aboard', 'TDC: the Torpedo Data Computer, which works out where to aim &middot; angle on the bow: how far round the target is turned from coming straight at you (0 head on, 90 broadside) &middot; MARK: take the bearing (and range) now', 'the real terms, as the crews used them', 0],
    ['', 'Fox: the fleet broadcast from the shore, with convoy reports &middot; bells: the engine orders (one third, two thirds, standard, full) &middot; rig for depth charge: shut every door and stop every noise', '', 0],
    ['', 'negative: the small tank flooded to make her heavy for a fast dive, blown to the mark at depth &middot; green board: every hull opening shut (the Christmas tree all green): safe to dive', '', 0],
    ['Restart', ['restart'], '', 0],
    ['Menus', ['pause', 'manual'], '', 0],
    ['Display', ['help', 'map', 'mapOut', 'mapIn', 'quality', 'mute'], '', 0],
  ],
});
