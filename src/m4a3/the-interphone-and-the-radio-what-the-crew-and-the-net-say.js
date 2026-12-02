/* THE INTERPHONE AND THE RADIO (PLAN_M4A3_Sherman_Tank 5, 7.1, 10; T4). What the crew say to each other on the interphone (the commander's
   orders, the gunner's ON THE WAY, the loader's UP, the driver's ROUGH and CHANGING COURSE) and what comes in on the radio net, on a
   strip at the foot of the screen, on the right (the orders box is on the left), at every station: the last few lines, each fading after a while. The commander's radio orders are the
   third page of his orders box (G three times): the call for air support (the shared AIRSUP's American side: two P-51s from the nearest
   field, to where he is looking) and the reports to the company.
   The tank's own box: the PCE's radio paper and phone box are the PCE's (one ship's radio room and phone talkers); a tank's crew wear
   one interphone, so it is a strip of a few lines, not a paper. */
var IPH = { L: [], el: null, t: 0, pitch0: 0, roughT: 0 };
const IPH_KEEP = 14 /* seconds a line stays */;
/* who says it, and what; radio: on the net (marked, in another colour) */
function iphSay(who, txt, radio) {
  if (!IPH) return;
  IPH.L.push({ who, txt, radio: !!radio, t: IPH.t });
  if (IPH.L.length > 5) IPH.L.shift();
}
function iphEl() {
  if (IPH.el) return IPH.el;
  const e = document.createElement('div');
  e.style.cssText = (MOB ? 'position:fixed;left:50%;transform:translateX(-50%);top:92px;' /* on a phone, clear of the touch controls */ : 'position:fixed;right:12px;bottom:56px;') + 'min-width:280px;max-width:44vw;font:13px/1.45 monospace;color:#e8eef0;background:rgba(18,26,30,.62);border-radius:6px;padding:5px 10px;pointer-events:none;z-index:6;display:none;text-align:left';
  document.body.appendChild(e);
  return (IPH.el = e);
}
/* each frame: the driver's warnings, the strip drawn */
function iphStep(dt) {
  IPH.t += dt;
  /* the driver warns the gunner of rough ground (the hull pitching fast) */
  const rate = Math.abs(DRV.pitch - IPH.pitch0) / Math.max(dt, 1e-3);
  IPH.pitch0 = DRV.pitch;
  IPH.roughT = Math.max(0, IPH.roughT - dt);
  if (rate > 0.25 && Math.abs(DRV.v) > 2 && !IPH.roughT && (CMD.on || NAV.on)) (iphSay('DRIVER', 'ROUGH'), (IPH.roughT = 8));
  const L = IPH.L.filter((l) => IPH.t - l.t < IPH_KEEP),
    e = iphEl(),
    show = started && L.length && !PHOTO.on;
  e.style.display = show ? 'block' : 'none';
  if (!show) return;
  e.innerHTML = L.map(
    (l) =>
      '<div style="opacity:' + Math.min(1, (IPH_KEEP - (IPH.t - l.t)) / 3).toFixed(2) + '">' + (l.radio ? '<span style="color:#ffd27a">RADIO </span>' : '') + '<b style="color:#9fc3d6">' + l.who + ':</b> ' + l.txt + '</div>',
  ).join('');
}
function iphReset() {
  if (IPH) IPH.L.length = 0;
}
/* the radio orders (the commander's third page) */
CMD_ORD.push(
  [
    'RADIO - AIR SUPPORT ON WHAT I LOOK AT',
    () => {
      if (TDMG.radio) return note('THE RADIO IS OUT');
      const t = gunTarget(),
        p = t ? t.p : pos.clone();
      iphSay('COMMANDER', 'KAMOME CONTROL, THIS IS TANK SIX-FOUR: REQUEST AIR SUPPORT, ENEMY ' + (t ? 'AT THE TARGET I AM MARKING' : 'NEAR MY POSITION') + ', OVER', true);
      const ok = AIRSUP.call('us', p, 'TANK 64');
      iphSay('KAMOME CONTROL', ok ? 'SIX-FOUR, TWO MUSTANGS SCRAMBLED, MARK YOUR TARGET WITH SMOKE, OUT' : 'SIX-FOUR, NO AIRCRAFT AVAILABLE NOW, OUT', true);
      CMD.last = 'RADIO - AIR SUPPORT';
    },
  ],
  [
    'RADIO - REPORT POSITION',
    () => {
      if (TDMG.radio) return note('THE RADIO IS OUT');
      const g = Math.round(((((-TANK.hdg * 180) / Math.PI) % 360) + 360) % 360);
      iphSay('COMMANDER', 'BAKER SIX, THIS IS SIX-FOUR: AT ' + Math.round(pos.x) + ' ' + Math.round(-pos.z) + ', HEADING ' + String(g).padStart(3, '0') + ', ' + (G75.ready.AP + G75.floor.AP + G75.ready.HE + G75.floor.HE + G75.ready.SMK + G75.floor.SMK) + ' ROUNDS, OVER', true);
      iphSay('BAKER SIX', 'SIX-FOUR, ROGER, OUT', true);
      CMD.last = 'RADIO - REPORT';
    },
  ],
);
