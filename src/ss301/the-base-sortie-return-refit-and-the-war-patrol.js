/* =====================================================================================================================
   THE BASE AND THE WAR PATROL (R4 and R7, PLAN_Roncador_SS-301 4.3 and 10.1)
   AT LOCKWOOD: she starts alongside USS Sperry with her lines out; the first bell takes them in. At the pass the signal station
   challenges (War Instructions 5: recognition): J gives the reply; a boat that does not answer within a minute is reported and held
   for identification (a mark in the patrol report). Coming back, she is brought alongside the tender (under a knot, within 40 m of
   her berth, heading with the tender): MOORED, and the refit begins: the damage repaired, the battery and air topped up, the
   torpedoes loaded (the 1945 mix, mostly Mk 18; or all steam; or all electric), the patrol report written.
   THE WAR PATROL: the operation order gives a patrol area on the enemy's side of the strait. In the area the Fox (the shore's
   contact messages, ULTRA in all but name) reports convoys as they come, every 40-80 minutes; a convoy of three to six marus with
   two to four escorts. The patrol ends alongside the tender; the report gives the tonnage sunk (Type 2A 6,600 tons, Type 2TL
   10,000, a Ukuru 940), the torpedoes and hits, the periscope's exposure, the damage, and the doctrine kept.
   ===================================================================================================================== */
const SUBB = { moored: false, chal: 0, chalT: 0, chalOK: false, held: false, log: [], sunk: [], area: null, foxT: 0, patrolT: 0, refit: false };
const TONS = { 'jp-type2a': 6600, 'jp-type2tl': 10000, 'jp-ukuru': 940 };
/* the berth: outboard of the tender (the role's subBerth) */
function subBerthNear() {
  const b = subBerth(),
    d = Math.hypot(pos.x - b.x, pos.z - b.z),
    dh = Math.abs(angN(((SUB.hdg + Math.PI / 2 - b.yw) * 180) / Math.PI));
  return { d, dh, b };
}
function subUnmoor() {
  if (!SUBB.moored) return;
  SUBB.moored = false;
  subSay('TAKE IN ALL LINES. UNDER WAY FROM ALONGSIDE SPERRY', 'OOD');
  subLog('Under way from alongside USS Sperry, Submarine Base Lockwood.');
}
function subLog(txt) {
  const h = SUBB.patrolT / 3600;
  SUBB.log.push((h < 10 ? '0' : '') + h.toFixed(1) + ' h: ' + txt);
}
/* each step: the lines, the challenge at the pass, coming alongside, the Fox */
function subBaseStep(h) {
  SUBB.patrolT += h;
  if (SUBB.moored) {
    const b = subBerth();
    pos.x = b.x;
    pos.z = b.z;
    SUBP.u = 0;
    SUB.hdg = b.yw - Math.PI / 2;
    return;
  }
  const A = FS.ATOLL,
    [px, pz] = A.on(A.TP),
    dp = Math.hypot(pos.x - px, pos.z - pz);
  /* the challenge: once each passage, within 1,200 m of the pass */
  if (dp < 1200 && !SUBB.chal && !subUnder()) {
    SUBB.chal = 1;
    SUBB.chalT = 60;
    SUBB.chalOK = false;
    subSay('THE SIGNAL STATION IS FLASHING THE CHALLENGE. ANSWER IT (J)', 'SIGNALMAN');
  }
  if (SUBB.chal === 1 && !SUBB.chalOK) {
    SUBB.chalT -= h;
    if (SUBB.chalT <= 0) (SUBB.chal = 2), (SUBB.held = true), subSay('NO REPLY: HARBOUR ENTRANCE CONTROL HOLDS YOU FOR IDENTIFICATION', 'SIGNALMAN'), subLog('Failed to answer the challenge at the pass; held for identification.');
  }
  if (dp > 2500 && SUBB.chal) SUBB.chal = 0 /* clear of the pass: the next passage is challenged again */;
  /* coming alongside */
  const n = subBerthNear();
  if (n.d < 40 && Math.abs(SUBP.u) < 0.52 && (n.dh < 20 || n.dh > 160) && SUBP.state === 'surf' && SUBM.id === 'patrol' && SUBB.patrolT > 120) subMoor();
  /* the Fox, in the patrol area */
  if (SUBM.id === 'patrol' && SUBB.area) {
    const inArea = Math.hypot(pos.x - SUBB.area[0], pos.z - SUBB.area[1]) < 18000,
      live = SHIPPING.L.some((s) => !s.esc && s.t && !s.t.dead && Math.hypot(s.m.position.x - pos.x, s.m.position.z - pos.z) < 30000);
    if (inArea && !live) {
      SUBB.foxT -= h;
      if (SUBB.foxT <= 0) subFox();
    }
  }
}
function subChallengeReply() {
  if (SUBB.chal !== 1) return note('NO CHALLENGE TO ANSWER');
  SUBB.chalOK = true;
  SUBB.chal = 2;
  subSay('REPLY MADE. THE SIGNAL STATION ACKNOWLEDGES: PROCEED', 'SIGNALMAN');
}
/* a convoy reported by the Fox: 22 km off, its course crossing the area */
function subFox() {
  SUBB.foxT = (2400 + Math.random() * 2400) * (FM.on ? 1 : 0.7);
  const a = Math.random() * Math.PI * 2,
    r = 22000,
    x = pos.x + Math.cos(a) * r,
    z = pos.z + Math.sin(a) * r,
    yw = Math.atan2(-(pos.z - z), pos.x - x) + gss() * 0.35 /* heading past her */,
    v = (7 + Math.random() * 3) * SUBP.KN,
    n = 3 + Math.floor(Math.random() * 4),
    e = 2 + Math.floor(Math.random() * 3);
  const C = convoyMake(x, z, yw, v, n, e, Math.random() < 0.5 ? 'A' : 'B');
  if ((WX.lt || 0) <= 0.35 && Math.random() < 0.6) airMake(x, z, 9000 + Math.random() * 3000).conv = C /* by day, most convoys have a Betty over them */;
  const brg = brgOf(x - pos.x, z - pos.z),
    crs = brgOf(Math.cos(yw), -Math.sin(yw));
  const msg = 'FOX (THE FLEET BROADCAST): CONVOY OF ' + n + ' MARUS, ' + e + ' ESCORTS, ' + Math.round(r / 1852) + ' MILES BEARING ' + pad3(brg + gss() * 5) + ' FROM YOU, COURSE ' + pad3(crs + gss() * 8) + ', SPEED ' + Math.round(v / SUBP.KN);
  subRadio(msg);
  subSay(msg, 'RADIO');
  subLog('Fox: a convoy of ' + n + ' with ' + e + ' escorts reported.');
}
/* moored: the refit and the report */
function subMoor() {
  SUBB.moored = true;
  SUBP.bell = 3;
  SUBP.u = 0;
  subSay('MOORED ALONGSIDE SPERRY. DOUBLE UP ALL LINES', 'OOD');
  subLog('Moored alongside USS Sperry. End of patrol.');
  subRefit(true);
}
function subRefit(on) {
  let el = document.getElementById('subRefit');
  if (!el) {
    el = document.createElement('div');
    el.id = 'subRefit';
    el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(720px,94vw);max-height:86vh;overflow:auto;background:rgba(14,20,26,.96);color:#d8d4c4;border:1px solid #c9a35a;border-radius:8px;padding:18px 22px;z-index:30;font:14px/1.5 sans-serif;display:none';
    document.body.appendChild(el);
  }
  if (!on) return (el.style.display = 'none'), (SUBB.refit = false), (paused = false);
  SUBB.refit = true;
  paused = true;
  const tons = SUBB.sunk.reduce((a, s) => a + s[1], 0);
  el.innerHTML =
    '<h2 style="margin:0 0 6px;color:#c9a35a;letter-spacing:.08em">PATROL REPORT · USS RONCADOR (SS-301)</h2>' +
    '<div>Patrol time ' + (SUBB.patrolT / 3600).toFixed(1) + ' hours · ' + SUBB.sunk.length + ' ships sunk, ' + tons.toLocaleString() + ' tons · ' + STUBE.fired + ' torpedoes fired, ' + STUBE.hits + ' hits · periscope up ' + Math.round(SCOPE.total) + ' s in all · hull damage ' + Math.round(SUBP.dmg * 100) + '%' + (SUBB.held ? ' · held at the pass' : '') + '</div>' +
    (SUBB.sunk.length ? '<h3 style="margin:10px 0 2px">Sunk</h3>' + SUBB.sunk.map((s) => '<div>' + s[0] + ', ' + s[1].toLocaleString() + ' tons</div>').join('') : '') +
    '<div style="margin-top:6px">Qualification: ' + squalSummary() + '</div>' +
    '<h3 style="margin:10px 0 2px">Narrative</h3><div style="font-family:monospace;font-size:12px;max-height:180px;overflow:auto">' + (SUBB.log.length ? SUBB.log.join('<br>') : 'No entries.') + '</div>' +
    '<h3 style="margin:10px 0 2px">The refit alongside Sperry</h3><div>Repairs made, the battery charged, the banks at 3,000 psi, fuel and stores aboard, the crew rested at the camp. Load the torpedoes:</div>' +
    '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button data-l="mix">The 1945 mix (mostly Mk 18)</button><button data-l="steam">All Mk 14 / 23 (fast, a wake)</button><button data-l="elec">All Mk 18 (wakeless, slow)</button></div>';
  el.style.display = '';
  el.querySelectorAll('button').forEach((b) => (b.onclick = () => subReload(b.dataset.l)));
}
function subReload(kind) {
  tubesReset();
  if (kind !== 'mix') {
    const ty = kind === 'steam' ? 'mk23' : 'mk18';
    STUBE.T.forEach((t) => (t.ty = ty));
    STUBE.rack.f = STUBE.rack.f.map(() => ty);
    STUBE.rack.a = STUBE.rack.a.map(() => ty);
  }
  Object.assign(SUBP, { dmg: 0, bat: 1, air: 3000, co2: 0.04 });
  saaReset() /* the 40 mm and 20 mm magazines refilled */;
  SGUN.ammo = 120;
  for (const k of ['leak', 'planes', 'motor', 'air']) DMGI[k] = 0;
  SUBB.sunk = [];
  SUBB.log = [];
  SUBB.patrolT = 0;
  SUBB.held = false;
  subRefit(false);
  subSay('REFIT COMPLETE. READY FOR SEA. RING A BELL TO TAKE IN THE LINES', 'CAPTAIN');
}
/* a ship of hers sunk: to the report */
function subSunk(ship) {
  if (!ship || ship.subCounted) return;
  ship.subCounted = true;
  const s = SHIPPING.L.find((q) => q.t === ship),
    tons = s ? TONS[s.id] || 1000 : 1000,
    nm = s ? (s.id === 'jp-type2tl' ? 'Tanker (Type 2TL)' : s.id === 'jp-ukuru' ? 'Escort (Ukuru class)' : 'Cargo ship (Type 2A)') : 'A ship';
  SUBB.sunk.push([nm, tons]);
  subLog('Sank a ' + nm.toLowerCase() + ', about ' + tons.toLocaleString() + ' tons.');
}
