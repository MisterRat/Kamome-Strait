/* =====================================================================================================================
   THE ENEMY'S ANTI-SUBMARINE WORK AND WHAT IT DOES TO HER (R3, PLAN_Roncador_SS-301 7.3 and 8)
   CONVOYS: merchants in two columns 600 yd apart in column and 1,000 between columns, the escorts (Ukuru-class kaibokan) ahead and on
   the bows; the whole convoy zigzags on one plan, 7-10 knots (War Instructions 702-707). Hit, the merchants turn away from the threat.
   THE ESCORTS (US Naval Technical Mission to Japan S-24; WDR-58): the Type 93 sonar, about the early QC's (1937) quality: it finds a
   boat at up to about 2,000 m with the escort under 14 knots, less on a boat below the layer or end-on; within about 300 m it loses
   her under the ship; its listening hears a boat making more than 3 knots within about 3,000 m. Lookouts see a periscope's feather
   within about 4,000 m (more at speed, in calm water), a surfaced boat by day within about 9 km (at night about 2.5 km). A torpedo's
   wake or its hit gives the firing point roughly.
   The attack: in at 16 knots on the contact's datum, a pattern of 8 charges (the Type 95's 100 kg, rails and throwers) over the
   spot, their depths set across 30 to 90 m since they cannot measure hers (the deepest setting short of a fleet boat's test depth:
   the reason going deep works); then back over the datum, searching, pinging; they hold her down for 20 minutes without a contact
   (game mode 10) before going back to the convoy. Game mode halves every chance of finding her and doubles their errors and times.
   THE CHARGES' HARM (War Instructions, for a 300 lb charge, scaled to the 100 kg by the cube root): within 3.8 m of her hull the
   hull ruptures; within 7.7 m serious harm (a leak, a jammed plane, cells cracked, a motor out); within 16.5 m a shaking. Rigged for
   depth charge (M: the doors shut, the auxiliaries stopped, a minute to rig), the harm spreads less and she is quieter (1/3 speed).
   ===================================================================================================================== */
const SASW = { charges: [], layer: 180, alert: 0, seen: 0, events: [], kills: 0 };
const DMGI = { leak: 0, planes: 0, motor: 0, air: 0, list: [] } /* damage being repaired: seconds left */;
function subAswReset() {
  SASW.charges.length = 0;
  SASW.events.length = 0;
  SASW.alert = SASW.seen = SASW.kills = 0;
  SASW.ping = -99;
  if (typeof SNR !== 'undefined') (SNR.hist.length = 0), (SNR.brg = 0) /* the sound man's picture starts afresh */;
  SASW.layer = 120 + Math.random() * 120 /* the thermal layer, ft */;
  Object.assign(DMGI, { leak: 0, planes: 0, motor: 0, air: 0 });
  DMGI.list.length = 0;
  SUBP.rig = 0;
  SUBP.rigT = 0;
  SUBP.shake = 0;
}
const gmK = () => (FM.on ? 1 : 0.5) * (SASW.df !== undefined && SUBP.t - SASW.df < 1800 ? 1.5 : 1) /* the enemy's chances: game mode halves them; sharper for half an hour after she transmits */;
/* a convoy: n merchants, e escorts, its guide at (x, z) on base course yw (her bow (cos yw, 0, -sin yw)) at v m/s, zigzag plan */
function convoyMake(x, z, yw, v, n, e, zig) {
  const C = { yw, v, ships: [], esc: [] },
    ax = Math.cos(yw),
    az = -Math.sin(yw),
    sx = Math.sin(yw),
    sz = Math.cos(yw) /* to starboard */;
  const at = (al, ac) => [x + ax * al + sx * ac, z + az * al + sz * ac];
  const kinds = ['jp-type2a', 'jp-type2tl', 'jp-type2a', 'jp-type2a', 'jp-type2tl', 'jp-type2a'];
  for (let i = 0; i < n; i++) {
    const col = i % 2,
      row = Math.floor(i / 2),
      [px, pz] = at(-row * 550, (col - 0.5) * 915);
    C.ships.push(SHIPPING.make(kinds[i % kinds.length], { x: px, z: pz, yw, v, kind: kinds[i % kinds.length] === 'jp-type2tl' ? 'tanker' : 'cargo', zig, name: 'MARU' }));
  }
  const ES = [[1500, 0], [700, -1300], [700, 1300], [-1600, 0]];
  for (let i = 0; i < e; i++) {
    const [al, ac] = ES[i],
      [px, pz] = at(al, ac),
      s = SHIPPING.make('jp-ukuru', { x: px, z: pz, yw, v, kind: 'escort', zig, name: 'ESCORT' });
    s.ai = true;
    s.want = yw;
    s.esc = { mode: 'screen', off: [al, ac], datum: null, pingT: Math.random() * 8, lost: 0, runs: 0, gunT: 0, conv: C };
    C.esc.push(s);
  }
  C.guide = C.ships[0];
  return C;
}
/* the boat's noise and what shows of her, for the escorts */
const subNoisy = () => Math.abs(SUBP.u) / SUBP.KN > (SUBP.rig ? 99 : 3);
function subAswDatum(s, err) {
  const k = FM.on ? 1 : 2;
  s.esc.datum = { x: pos.x + gss() * err * k, z: pos.z + gss() * err * k, t: SUBP.t };
}
/* an alarm for the whole screen: the escorts go for the datum (a hit, a wake, a sighting) */
function subAswAlarm(x, z, why) {
  for (const s of SHIPPING.L) if (s.esc && s.t && !s.t.dead) {
    const k = FM.on ? 1 : 2;
    s.esc.datum = { x: x + gss() * 300 * k, z: z + gss() * 300 * k, t: SUBP.t };
    if (s.esc.mode === 'screen') s.esc.mode = 'hunt';
  }
  if (!SASW.alert) subSay(why, 'SOUND');
  SASW.alert = 1;
  /* the merchants turn away from it and put on a knot */
  for (const s of SHIPPING.L)
    if (!s.esc && s.t && !s.t.dead && !s.scattered) {
      const away = Math.atan2(-(s.m.position.z - z), s.m.position.x - x) /* away from the threat, as the runner's yaw */;
      s.c0 = away;
      s.v = s.v0 + 0.5;
      s.scattered = true;
    }
}
/* each step: the escorts' search, attacks and guns; the charges sinking and going off */
function subAswStep(h) {
  const night = (WX.lt || 0) > 0.35,
    keel = subKeel(),
    showing = SCOPE.up > 0.3 && SUBP.d - scopeH() < -0.3,
    surf = SUBP.d < 2.5;
  for (const s of SHIPPING.L) {
    const E = s.esc;
    if (!E || !s.t || s.t.dead) continue;
    const dx = pos.x - s.m.position.x,
      dz = pos.z - s.m.position.z,
      r = Math.hypot(dx, dz);
    E.pingT -= h;
    /* ---- finding her ---- */
    let found = 0;
    if (E.pingT <= 0) {
      E.pingT = E.mode === 'screen' ? 8 : 3;
      const fast = s.v > 7.2;
      if (!fast && r < 2000 && r > 300 && E.mode !== 'screen' ? true : !fast && r < 1600 && r > 300) {
        const aspect = 0.55 + 0.45 * Math.abs(Math.sin(Math.atan2(dx, -dz) - SUB.hdg)),
          deep = keel > SASW.layer ? 0.4 : 1,
          bottomed = SUBP.aground && Math.abs(SUBP.u) < 0.3 ? 0.45 : 1 /* lying on the bottom: her echo is lost in the bottom's */,
          p = 0.35 * aspect * deep * bottomed * (1 - r / 2200) * gmK();
        if (Math.random() < p) found = 50 /* a sonar contact: close */;
      }
      if (r < 6000 && E.mode !== 'screen') SASW.ping = SUBP.t /* the sound man hears it pinging */;
    }
    if (!found && s.v < 4.2 && subNoisy() && r < 3000 && Math.random() < 0.1 * h * gmK()) found = 150 /* listening */;
    if (!found && showing && r < 4000 && Math.random() < 0.004 * h * gmK() * (Math.abs(SUBP.u) > 1.5 ? 3 : 1) * (SCOPE.hi ? 1 : 1.2) * (night ? 0.2 : 1)) found = 150, subSay('THEY HAVE SEEN THE SCOPE!', 'SOUND');
    if (!found && surf && r < (night ? 2500 : 9000) && Math.random() < 0.2 * h * gmK()) found = 80;
    if (found) {
      subAswDatum(s, found);
      E.lost = 0;
      if (E.mode === 'screen' || E.mode === 'hunt') {
        E.mode = 'attack';
        subSay(E.runs ? 'HE HAS HER AGAIN. HE IS STARTING HIS RUN' : 'ESCORT TURNING TOWARD! HE IS STARTING HIS RUN', 'SOUND');
        subAswAlarm(pos.x, pos.z, 'THE ESCORTS ARE ALERTED');
      }
    } else if (E.mode !== 'screen') E.lost += h;
    /* ---- moving ---- */
    if (E.mode === 'screen' && !E.conv) {
      /* a patrol boat with no convoy (off a harbour): its own beat, on its base course (its mission turns it at the ends) */
      s.want = s.c0;
      s.v = s.v0;
    } else if (E.mode === 'screen') {
      const g = E.conv.guide,
        cy = g.yw,
        gx = g.m.position.x + Math.cos(cy) * E.off[0] + Math.sin(cy) * E.off[1],
        gz = g.m.position.z - Math.sin(cy) * E.off[0] + Math.cos(cy) * E.off[1],
        ex = gx - s.m.position.x,
        ez = gz - s.m.position.z,
        de = Math.hypot(ex, ez);
      s.want = de > 150 ? Math.atan2(-ez, ex) : g.yw;
      s.v = de > 150 ? Math.min(8.2, g.v + de / 300) : g.v;
    } else if (E.datum) {
      const ex = E.datum.x - s.m.position.x,
        ez = E.datum.z - s.m.position.z,
        de = Math.hypot(ex, ez);
      if (E.mode === 'attack') {
        s.want = Math.atan2(-ez, ex);
        s.v = 8.2 /* 16 knots */;
        if (de < 60) {
          subAswPattern(s);
          E.mode = 'hunt';
          E.runs++;
          E.reT = 0;
        }
      } else {
        /* hunt: open out and circle the datum at 10 knots, pinging, until a contact or the hold-down time runs out */
        E.reT = (E.reT || 0) + h;
        const tang = Math.atan2(-ez, ex) + (de > 700 ? 0.3 : 1.4);
        s.want = E.reT < 40 ? s.yw : tang;
        s.v = 5.1;
        if (E.lost > (FM.on ? 1200 : 600)) {
          E.mode = 'screen';
          E.datum = null;
          subSay('THE ESCORT HAS GIVEN UP: HIS SCREWS ARE GOING AWAY', 'SOUND');
        }
      }
    }
    /* ---- guns at a surfaced boat (the 12 cm) ---- */
    if (surf && E.mode !== 'screen' && r < (night ? 3000 : 8000)) {
      E.gunT -= h;
      if (E.gunT <= 0) {
        E.gunT = 8;
        const hit = Math.random() < 0.12 * gmK() * (1 - r / 8500);
        const sp = new THREE.Vector3(pos.x + gss() * (hit ? 4 : 40), OCEAN.Y, pos.z + gss() * (hit ? 4 : 40));
        fxAdd(sp.clone().setY(OCEAN.Y + 4), 0xe9eef0, 3, 10, 1.6, 6, false);
        if (hit) (SUBP.dmg = Math.min(1, SUBP.dmg + 0.06)), subSay('HIT BY A SHELL! DAMAGE TO THE FAIRWATER', 'OOD'), (SUBP.shake = 0.6);
        if (typeof SND !== 'undefined' && SND.boom) SND.boom(sp, hit ? 4 : 2);
      }
    }
  }
  /* ---- the charges: sinking at about 3 m/s, going off at their set depth ---- */
  for (let i = SASW.charges.length - 1; i >= 0; i--) {
    const c = SASW.charges[i];
    c.y -= 3 * h;
    const bot = OCEAN.Y - OCEAN.depthAt(c.x, c.z);
    if (c.y > c.set && c.y > bot) continue /* set deeper than the bottom: it goes off there */;
    SASW.charges.splice(i, 1);
    const p = new THREE.Vector3(c.x, c.y, c.z),
      dd = SUB.s ? SUBS.capsule(SUB.s, p) : 1e9;
    if (SUB.s && Math.hypot(c.x - pos.x, c.z - pos.z) < 4000) (SUBP.shake = Math.max(SUBP.shake, Math.min(1.2, 12 / (dd + 6)))), typeof SND !== 'undefined' && SND.boom && SND.boom(pos, Math.min(10, 40 / (dd + 4)));
    fxAdd(new THREE.Vector3(c.x, OCEAN.Y + 3, c.z), 0xeef2f4, 5, 18, 2.4, 9, false) /* the boil on the surface */;
    subCharge(dd / (c.k || 1)) /* a bigger charge (a plane's 250 kg bomb): its rings scaled by the cube root */;
  }
  SUBP.shake = Math.max(0, (SUBP.shake || 0) - h * 0.8);
  /* ---- rigging for depth charge, and the repairs ---- */
  if (SUBP.rigWant !== undefined && SUBP.rigT > 0) {
    SUBP.rigT -= h;
    if (SUBP.rigT <= 0) (SUBP.rig = SUBP.rigWant), subSay(SUBP.rig ? 'RIGGED FOR DEPTH CHARGE AND SILENT RUNNING' : 'SECURED FROM DEPTH CHARGE', 'CHIEF OF THE BOAT');
  }
  for (const k of ['leak', 'planes', 'motor', 'air'])
    if (DMGI[k] > 0) {
      DMGI[k] -= h;
      if (DMGI[k] <= 0) subSay({ leak: 'THE LEAK IS STOPPED', planes: 'THE STERN PLANES ARE FREE', motor: 'THE MOTOR IS BACK ON THE LINE', air: 'THE AIR LEAK IS SHUT OFF' }[k], 'DAMAGE CONTROL');
    }
  if (DMGI.leak > 0) SUBP.dmg = Math.min(1, SUBP.dmg + h * 0.0004) /* the water coming in */;
  if (DMGI.air > 0) SUBP.air = Math.max(0, SUBP.air - h * 2);
  if (SUBP.dmg >= 1 && !SUBP.lost) SUBP.lost = 'flooded';
}
/* a pattern of 8: along his track over the datum, the throwers' to each side; depths across 30 to 90 m */
function subAswPattern(s) {
  const yw = s.yw,
    ax = Math.cos(yw),
    az = -Math.sin(yw);
  for (let i = 0; i < 8; i++) {
    const al = -40 + (i % 4) * 27,
      ac = i < 4 ? 0 : (i % 2 ? 1 : -1) * 35;
    SASW.charges.push({ x: s.m.position.x + ax * al + az * ac, z: s.m.position.z + az * al - ax * ac, y: OCEAN.Y, set: OCEAN.Y - (30 + Math.random() * 60) });
  }
  subSay('SPLASHES! DEPTH CHARGES ON THE WAY DOWN', 'SOUND');
}
/* one charge's harm, by its distance from her hull (m) */
function subCharge(dd) {
  const rig = SUBP.rig ? 0.7 : 1,
    hcK = FM.on ? 1 : 0.6;
  if (dd < 3.8) {
    SUBP.dmg = Math.min(1, SUBP.dmg + 0.55 * rig * hcK);
    DMGI.leak = Math.max(DMGI.leak, 600);
    subSay('THE HULL IS RUPTURED! FLOODING IN THE ' + ['FORWARD TORPEDO ROOM', 'AFTER BATTERY', 'MANEUVERING ROOM', 'AFTER TORPEDO ROOM'][Math.floor(Math.random() * 4)], 'DAMAGE CONTROL');
  } else if (dd < 7.7) {
    SUBP.dmg = Math.min(1, SUBP.dmg + 0.12 * rig * hcK);
    const k = ['leak', 'planes', 'motor', 'air', 'battery'][Math.floor(Math.random() * 5)],
      T = FM.on ? 1 : 0.5;
    if (k === 'battery') (SUBP.bat = Math.max(0, SUBP.bat - 0.08)), subSay('CELLS CRACKED IN THE AFTER BATTERY', 'DAMAGE CONTROL');
    else (DMGI[k] = Math.max(DMGI[k], { leak: 300, planes: 180, motor: 240, air: 200 }[k] * T)), subSay({ leak: 'A LEAK AT THE STERN TUBE GLANDS', planes: 'THE STERN PLANES ARE JAMMED', motor: 'A MAIN MOTOR IS OFF THE LINE', air: 'HIGH-PRESSURE AIR LEAKING' }[k], 'DAMAGE CONTROL');
  } else if (dd < 16.5) {
    SUBP.dmg = Math.min(1, SUBP.dmg + 0.015 * rig);
    subSay('CLOSE! LIGHTS OUT, GAUGE GLASSES BROKEN', 'CONTROL');
  } else if (dd < 60) subSay('A CHARGE, NOT CLOSE', 'SOUND');
}
/* M: rig for depth charge and silent running (a minute), or secure from it */
function subRig() {
  SUBP.rigWant = !SUBP.rig;
  SUBP.rigT = SUBP.rigWant ? 60 : 20;
  if (SUBP.rigWant && SUBP.bell > 4) SUBP.bell = 4 /* silent: one-third */;
  subSay(SUBP.rigWant ? 'RIG FOR DEPTH CHARGE. RIG FOR SILENT RUNNING' : 'SECURE FROM DEPTH CHARGE', 'CAPTAIN');
}
