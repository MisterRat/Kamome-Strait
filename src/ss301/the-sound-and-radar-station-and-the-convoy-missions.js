/* =====================================================================================================================
   STATION 4, SOUND AND RADAR (R3, PLAN_Roncador_SS-301 5.4), and the convoy missions.
   SOUND (JK/QC): the listening picture, a bearing-against-time waterfall of the screws she hears (a merchant out to about 10 km, an
   escort about 8, less when she makes more than 6 knots herself), with each contact's turns (screw rpm: its speed) and kind; the
   escorts' pinging. Space sends the sound bearing nearest the trained bearing to the TDC (a sound attack: bearings only); R one QC
   ping for the range (it tells the escorts where she is, as it did).
   RADAR (SJ, from the Radar Operators' Manual): the PPI, surfaced or at radar depth (decks awash) only: ships out to 15-18,000 yd
   (escorts), 20-25,000 yd (merchants and tankers); accuracy a quarter of a degree and 25 yd + 0.1%. Space sends the range and bearing
   of the contact nearest the trained bearing to the TDC.
   ===================================================================================================================== */
{
  const F = SUBIN.F,
    CTD = SUBIN.CTD;
  SUBIN.STN[4] = [
    { name: 'SOUND (JK / QC)', e: [F(194), CTD + 1.6, -0.1], yaw: Math.PI / 2, pitch: -0.25, inside: true, fov: 72, panel: 'sound' },
    { name: 'RADAR (SJ)', e: [F(193), CTD + 1.6, 0.1], yaw: -Math.PI / 2, pitch: -0.2, inside: true, fov: 72, panel: 'radar' },
  ];
}
const SNR = { brg: 0, hist: [], histT: 0, pingT: 0, marks: [] };
/* what she hears: [ship, bearing, range, rpm] */
function sndContacts() {
  const self = Math.abs(SUBP.u) / SUBP.KN,
    deaf = self > 6 ? 0.5 : 1,
    L = [];
  for (const s of SHIPPING.L) {
    if (!s.t || s.t.dead || s.v < 0.3) continue;
    const dx = s.m.position.x - pos.x,
      dz = s.m.position.z - pos.z,
      r = Math.hypot(dx, dz),
      reach = (s.kind === 'escort' ? 8000 : 10000) * deaf * (0.6 + 0.4 * Math.min(1, s.v / 5));
    if (r < reach) L.push([s, brgOf(dx, dz), r, Math.round((s.v / SUBP.KN) * (s.kind === 'escort' ? 14.5 : 10))]);
  }
  return L.concat(shuntContacts(false)) /* I-58, in her hunt */;
}
function subRadarContacts() {
  if (SUBP.d > 2.6) return [];
  const L = [];
  for (const s of SHIPPING.L) {
    if (!s.t || s.t.dead) continue;
    const dx = s.m.position.x - pos.x,
      dz = s.m.position.z - pos.z,
      r = Math.hypot(dx, dz),
      reach = (s.kind === 'escort' ? 16500 : 22500) * 0.9144;
    if (r < reach && r > 330) L.push([s, brgOf(dx, dz), r]);
  }
  return L.concat(shuntContacts(true));
}
function sndStep(h) {
  SNR.histT += h;
  if (SNR.histT > 2) {
    SNR.histT = 0;
    SNR.hist.unshift(sndContacts().map((c) => [c[1], c[0].kind === 'escort']));
    if (SNR.hist.length > 110) SNR.hist.pop();
  }
}
/* Space at sound or radar: the contact nearest the trained bearing to the TDC */
function sndMark(radar) {
  const C = radar ? subRadarContacts() : sndContacts(),
    b0 = (subHdgDeg() + (viewYaw * 180) / Math.PI + (radar ? 0 : 0) + 360) % 360;
  if (radar && SUBP.d > 2.6) return note('THE SJ IS UNDER WATER: SURFACE OR COME TO RADAR DEPTH');
  let best = null,
    bd = 20;
  for (const c of C) {
    const e = Math.abs(angN(c[1] - SNR.brg));
    if (e < bd) (bd = e), (best = c);
  }
  if (!best) return note(radar ? 'NO RADAR CONTACT NEAR ' + Math.round(SNR.brg) : 'NOTHING HEARD NEAR ' + Math.round(SNR.brg));
  const s = best[0],
    hc = FM.on ? 1 : 0.5;
  SNR.marks.push([s, Math.abs(angN(SNR.brg - best[1]))]) /* for the sound drill */;
  if (TDC.tgt !== s) (TDC.tgt = s), (TDC.obs = []), (TDC.est = null), (TDC.len = s.len), (TDC.ok = false), (TDC.aobGuess = null);
  if (radar) {
    const b = best[1] + gss() * 0.25 * hc,
      r = best[2] + gss() * (22.9 + best[2] * 0.001) * hc;
    tdcObserve(b, r);
    note('RADAR: BEARING ' + b.toFixed(1) + ', RANGE ' + Math.round(r / 0.9144) + ' YD - MARK');
  } else {
    tdcObserve(best[1] + gss() * 1.5 * hc, null);
    note('SOUND BEARING ' + best[1].toFixed(0) + ' - MARK (' + best[3] + ' TURNS: ' + (s.kind === 'sub' ? 'A SUBMARINE: QUIET, TWIN SCREWS' : s.kind === 'escort' ? 'A WARSHIP, FAST SCREWS' : 'A MERCHANT, SLOW HEAVY SCREWS') + ')');
  }
  void b0;
}
function sndPing() {
  if (SUBP.t - SNR.pingT < 10) return;
  SNR.pingT = SUBP.t;
  const C = sndContacts().filter((c) => Math.abs(angN(c[1] - SNR.brg)) < 10 && c[2] < 2900);
  if (!C.length) return note('PING: NO ECHO');
  const c = C[0];
  if (TDC.tgt !== c[0]) (TDC.tgt = c[0]), (TDC.obs = []), (TDC.est = null), (TDC.len = c[0].len), (TDC.aobGuess = null);
  tdcObserve(c[1], c[2] * (1 + gss() * 0.02));
  note('PING: ECHO, RANGE ' + Math.round(c[2] / 0.9144) + ' YD');
  for (const s of SHIPPING.L) if (s.esc && Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z) < 6000) subAswDatum(s, 100), s.esc.mode === 'screen' && (s.esc.mode = 'attack');
}
/* the panels: the waterfall, and the PPI */
function sndPanel(kind, g) {
  g.textAlign = 'left';
  g.font = '12px sans-serif';
  if (kind === 'sound') {
    const X0 = 14,
      W = 360,
      Y0 = 14,
      Hh = 160;
    g.fillStyle = '#071510';
    g.fillRect(X0, Y0, W, Hh);
    /* bearings relative to her head, -180..180 across */
    for (let i = 0; i < SNR.hist.length; i++)
      for (const [b, esc] of SNR.hist[i]) {
        const rel = angN(b - subHdgDeg()),
          x = X0 + ((rel + 180) / 360) * W;
        g.fillStyle = esc ? 'rgba(255,150,90,.85)' : 'rgba(120,255,160,.75)';
        g.fillRect(x - 1, Y0 + i * (Hh / 110), 3, Hh / 110 + 0.5);
      }
    const rt = angN(SNR.brg - subHdgDeg()),
      xt = X0 + ((rt + 180) / 360) * W;
    g.strokeStyle = '#ffe070';
    g.beginPath();
    g.moveTo(xt, Y0);
    g.lineTo(xt, Y0 + Hh);
    g.stroke();
    g.fillStyle = '#9ab';
    g.fillText('180 PORT', X0, Y0 + Hh + 14);
    g.fillText('AHEAD', X0 + W / 2 - 18, Y0 + Hh + 14);
    g.fillText('180 STBD', X0 + W - 56, Y0 + Hh + 14);
    g.fillStyle = '#d8d4c4';
    g.fillText('TRAINED ' + Math.round(SNR.brg) + ' TRUE (Q / E)', 390, 24);
    const C = sndContacts().sort((a, b) => a[1] - b[1]);
    C.slice(0, 7).forEach((c, i) => g.fillText(Math.round(c[1]) + '°  ' + c[3] + ' turns  ' + (c[0].kind === 'escort' ? 'warship' : 'merchant'), 390, 46 + i * 17));
    if (SUBP.t - (SASW.ping || -99) < 6) (g.fillStyle = '#ff9070'), g.fillText('PINGING ON US!', 390, 172);
    else if (SUBP.rig) (g.fillStyle = '#9ab'), g.fillText('RIGGED FOR SILENT RUNNING', 390, 172);
  } else if (kind === 'radar') {
    const cx = 100,
      cy = 95,
      R = 82,
      maxR = 25000 * 0.9144;
    g.fillStyle = '#04120a';
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(80,200,120,.4)';
    for (const k of [0.25, 0.5, 0.75, 1]) g.beginPath(), g.arc(cx, cy, R * k, 0, 7), g.stroke();
    const sw = ((performance.now() / 1000) * 1.2) % (Math.PI * 2);
    g.strokeStyle = 'rgba(120,255,160,.7)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.sin(sw) * R, cy - Math.cos(sw) * R);
    g.stroke();
    const on = SUBP.d <= 2.6,
      C = subRadarContacts();
    for (const c of C) {
      const rel = ((c[1] - subHdgDeg()) * Math.PI) / 180,
        k = c[2] / maxR;
      g.fillStyle = c[0].kind === 'escort' ? '#ffc080' : '#90ffb0';
      g.fillRect(cx + Math.sin(rel) * R * k - 2, cy - Math.cos(rel) * R * k - 2, 4, 4);
    }
    const tb = ((SNR.brg - subHdgDeg()) * Math.PI) / 180;
    g.strokeStyle = '#ffe070';
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.sin(tb) * R, cy - Math.cos(tb) * R);
    g.stroke();
    g.fillStyle = '#d8d4c4';
    g.fillText(on ? 'SJ: 25,000 YD SCALE, HEAD UP \u00b7 ' + airSD() : 'SJ AND SD DOWN: SHE IS UNDER WATER', 200, 24);
    g.fillText('TRAINED ' + Math.round(SNR.brg) + ' (Q / E) · SPACE: RANGE AND BEARING TO THE TDC', 200, 44);
    C.sort((a, b) => a[2] - b[2])
      .slice(0, 6)
      .forEach((c, i) => g.fillText(Math.round(c[1]) + '°  ' + Math.round(c[2] / 0.9144) + ' yd  ' + (c[0].kind === 'escort' ? 'small, fast' : 'large'), 200, 68 + i * 17));
  }
}
/* ---- the convoy missions ---- */
SUB_MIS.push(
  ['convoy', 'Attack 3: Convoy by day', 'Four marus in two columns with two Ukuru-class escorts, zigzagging at 8 knots. A submerged approach through the screen; then go deep and survive the counter-attack.', 2],
  ['night', 'Attack 4: Convoy at night, on the surface', 'Night. A convoy of four with two escorts reported by the Fox. Track it on the SJ radar from the surface, get ahead, and attack on the surface with bearings from the bridge and ranges from the radar (station 4).', 4],
  ['hold', 'Evasion: Held down', 'Two escorts have you over the Kamome Trench. Battery 40%, carbon dioxide 2.5%. Survive an hour under them: deep below the layer (their charges are set no deeper than 300 ft), rigged for depth charge, changing course and speed as they run in.', 5],
);
function subConvoyMission(id) {
  const [x, z] = subOpenSea();
  if (id === 'night' && WX.time !== 'night') (SUBM.wx0 = WX.time), (WX.time = 'night'), WX.apply();
  pos.set(x, OCEAN.Y, z);
  SUB.hdg = 0;
  q.setFromAxisAngle(SUB.YAX, 0);
  if (id === 'night') Object.assign(SUBP, { state: 'surf', d: 0, mbt: 0, neg: 1, bell: 6, crs: 0, u: 14 * SUBP.KN });
  else Object.assign(SUBP, { mbt: 1, neg: 0, vents: false, bowOut: true, state: 'sub', d: 60 * SUBP.FT - SUBP.DRAUGHT, dOrd: id === 'hold' ? 250 : 60, bell: 4, u: 2 * SUBP.KN, crs: 0, trim: 0 });
  if (id === 'hold') {
    Object.assign(SUBP, { d: Math.min(200 * SUBP.FT, OCEAN.depthAt(x, z) - 6) - SUBP.DRAUGHT, dOrd: Math.round(Math.min(250, (OCEAN.depthAt(x, z) - 6) / SUBP.FT)), bat: 0.4, co2: 2.5 });
    const C = convoyMake(x + 3000, z - 3000, Math.PI, 0, 0, 2, 'none');
    for (const s of C.esc) (s.m.position.x = x + gss() * 1200), (s.m.position.z = z + 1500 + gss() * 600), subAswDatum(s, 200), (s.esc.mode = 'attack');
    SASW.alert = 1;
    SUBM.until = 3600;
    return;
  }
  /* the convoy ahead, crossing: its guide 9,000 yd off on the starboard bow, steering west-south-west */
  const r = (id === 'night' ? 14000 : 9000) * 0.9144,
    b = (35 * Math.PI) / 180;
  const C = convoyMake(x + Math.sin(b) * r, z - Math.cos(b) * r, Math.PI * 1.05, 8 * SUBP.KN, 4, 2, 'A');
  if (id === 'convoy') airMake(C.guide.m.position.x, C.guide.m.position.z, 10000).conv = C /* its air escort by day */;
  subSay(id === 'night' ? 'FOX (THE FLEET BROADCAST): CONVOY OF FOUR MARUS, TWO ESCORTS, COURSE ABOUT 260, SPEED 8. SJ CONTACT BEARING 035' : 'SMOKE AND MASTS BEARING 035! BATTLE STATIONS TORPEDO', 'OOD');
}
function subConvoyTick(dt) {
  if (SUBM.id === 'hold' && !SUBM.done) {
    if (SUBM.t > SUBM.until) (SUBM.done = true), note('MISSION COMPLETE: THEY HAVE GIVEN YOU UP. YOU SURVIVED THE HOLD-DOWN');
  }
  if ((SUBM.id === 'convoy' || SUBM.id === 'night') && !SUBM.done) {
    const merch = SHIPPING.L.filter((s) => !s.esc),
      sunk = merch.filter((s) => s.t && s.t.dead).length,
      away = merch.every((s) => s.t.dead || Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z) > 20000);
    if (sunk === merch.length || (away && SUBM.t > 600)) {
      SUBM.done = true;
      note('MISSION OVER: ' + sunk + ' OF ' + merch.length + ' SUNK, ' + SASW.kills + ' ESCORTS; ' + STUBE.fired + ' TORPEDOES, ' + STUBE.hits + ' HITS; HULL DAMAGE ' + Math.round(SUBP.dmg * 100) + '%');
    }
  }
}
