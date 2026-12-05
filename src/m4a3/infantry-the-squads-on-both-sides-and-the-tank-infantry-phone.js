/* INFANTRY: THE SQUADS ON BOTH SIDES AND THE TANK-INFANTRY PHONE (PLAN_M4A3_Sherman_Tank 7.2, 9, 10; T6). The infantry keep the
   tank-hunters off her; the tank kills what stops the infantry.
     an American squad   twelve men in a line abreast, moving by bounds toward its objective (half move while half cover); a squad
                         pinned by a fire port or by riflemen lies down and its leader calls the tank on the tank-infantry phone on her
                         rear hull ("TANK, MG IN THE BANK AHEAD, FIRE"): the commander's fire command THE INFANTRY'S TARGET (G twice)
                         lays the gunner on it. Its riflemen shoot the enemy they can see: the tank-hunters rushing her, the riflemen
     a Japanese squad    riflemen behind the walls and in the cane, firing on the Americans in reach; a counterattack moves on the
                         Americans' new foothold. Each man is a target (T): the machine guns, the 75's HE, the American riflemen
   A tank that runs ahead of its infantry is the tank-hunters' chance: they rush her from further off (INF.S.alone), and the mission
   counts the time she was alone. INF.S: the settings in one place (game settings). */
var INF = {
  /* the real figures (Hardcore), the game half as hard (figs): the enemy's fire on our squads halved; ours the same. The rates are
     estimates (no source gives a rifleman's chance a second): set so a squad in the open under a fire port is pinned in seconds */
  S: figs({
    men: 12,
    space: 4 /* m between men abreast */,
    pace: 2.8 /* m/s, moving */,
    bound: 18 /* m a half-squad moves at a time */,
    reach: 260 /* m: rifles in reach */,
    usHit: 0.04 /* chance a second that an American rifleman fells an enemy he can see */,
    jpHit: [0.025, '*'] /* chance a second that a Japanese rifleman fells an American in reach */,
    portHit: [0.06, '*'] /* chance a second, per man in its arc, that an active fire port fells one */,
    pinR: 320 /* m: a fire port this near pins a squad */,
    alone: 60 /* m: the tank this far ahead of the nearest American and she is alone */,
    rushAlone: 130 /* m: tank-hunters rush a tank alone from this far */,
  }),
  sq: [],
  call: null /* the infantry's target: { p, what } */,
  aloneT: 0,
  lost: 0,
  meshes: [],
};
/* a man: standing, facing +x; US olive drab and the M1 helmet, Japanese khaki and the Type 90 helmet */
function infModel(us) {
  const { part, bx, sph } = GX,
    C = us ? 0x5e5a3a : 0x7a6f4a,
    H = us ? 0x4a4b35 : 0x55583c;
  return [
    part(bx(0.22, 0.8, 0.34), C, 0, 0.4, 0) /* legs */,
    part(bx(0.26, 0.62, 0.42), C, 0, 1.1, 0) /* body */,
    part(sph(8), 0xc89a7a, 0.02, 1.53, 0, 0, 0, 0, 0.11, 0.12, 0.11),
    part(sph(8), H, 0.02, 1.6, 0, 0, 0, 0, us ? 0.16 : 0.15, 0.09, us ? 0.16 : 0.15) /* helmet */,
    part(bx(0.9, 0.06, 0.06), 0x3a2e20, 0.3, 1.15, 0.18, 0, 0, 0.5) /* rifle */,
  ];
}
let INF_GEO = null;
function infMesh(us) {
  INF_GEO = INF_GEO || { us: new GX.Acc().add(infModel(true), GX.xf(0, 0, 0, 0)).geometry(), jp: new GX.Acc().add(infModel(false), GX.xf(0, 0, 0, 0)).geometry() };
  const m = new THREE.Mesh(us ? INF_GEO.us : INF_GEO.jp, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(m);
  INF.meshes.push(m);
  return m;
}
/* a squad: side 'us' or 'jp', at (x, z), its objectives (points, in order; the last held), n men, facing f (heading) */
function infSquad(side, x, z, goals, n, f) {
  const S = INF.S,
    us = side === 'us',
    q0 = { side, goals: goals || [], gi: 0, men: [], st: 'hold', bt: 0, half: 0, pin: 0, name: '' };
  const rx = Math.cos(f || 0),
    rz = -Math.sin(f || 0) /* the right hand, across the line */;
  for (let i = 0; i < (n || S.men); i++) {
    const o = (i - ((n || S.men) - 1) / 2) * S.space,
      m = infMesh(us),
      mx = x + rx * o,
      mz = z + rz * o;
    m.position.set(mx, BA.GH(mx, mz), mz);
    m.rotation.y = (f || 0) + Math.PI / 2;
    const man = { m, o, alive: true, down: false };
    if (!us) {
      man.t = { m, lit: null, c: m.position, r: 0.5, hp: 0.25, hp0: 0.25, type: 'man', dead: false, s1: 1.6, col: 0x7a6f4a, kind: 'inf', y0: m.position.y, side: 'jp' };
      T.push(man.t);
    }
    q0.men.push(man);
  }
  q0.x = x;
  q0.z = z;
  q0.f = f || 0;
  INF.sq.push(q0);
  return q0;
}
function infClear() {
  if (!INF) return;
  for (const m of INF.meshes) scene.remove(m);
  for (const s of INF.sq)
    for (const man of s.men)
      if (man.t) {
        const i = T.indexOf(man.t);
        if (i >= 0) T.splice(i, 1);
      }
  Object.assign(INF, { sq: [], call: null, aloneT: 0, lost: 0, meshes: [] });
}
const infAlive = (s) => s.men.filter((m) => m.alive && !(m.t && m.t.dead));
/* the man's place: the squad's point, his offset across its line */
function infPlace(s, man) {
  const rx = Math.cos(s.f),
    rz = -Math.sin(s.f),
    x = s.x + rx * man.o + (man.half ? 0 : 0),
    z = s.z + rz * man.o;
  man.m.position.set(x, BA.GH(x, z) - (man.down ? 0.9 : 0), z);
  man.m.scale.y = man.down ? 0.45 : 1;
  man.m.rotation.y = s.f + Math.PI / 2;
}
/* the enemy a man of side can see in reach: the other side's living men, and (for the Americans) the rushing tank-hunters */
function infFoes(side, p, reach) {
  const R = reach || INF.S.reach /* a squad's own reach (the bailed-out crew's grease guns) */,
    out = [];
  for (const s of INF.sq) if (s.side !== side) for (const m of infAlive(s)) if (m.m.position.distanceTo(p) < R) out.push(m);
  if (side === 'us' && typeof EN5 !== 'undefined') for (const e of EN5.men) if (!e.t.dead && e.st !== 'done' && e.g.position.distanceTo(p) < (e.st === 'run' ? R : 45)) out.push({ hunter: e, m: e.g });
  return out;
}
function infFell(f) {
  if (f.hunter) return (f.hunter.t.dead = true), (f.hunter.g.visible = false), (f.hunter.st = 'done');
  if (f.t) return damage(f.t, 1);
  f.alive = false;
  f.m.visible = false;
  INF.lost++;
}
/* the fire ports and the enemy riflemen that pin a squad: the nearest active one */
function infPinnedBy(s) {
  if (typeof EN5 === 'undefined') return null;
  let best = null,
    bd = INF.S.pinR;
  for (const c of EN5.caves) {
    if (c.t.dead || c.sup > 0) continue;
    const d = Math.hypot(c.port.x - s.x, c.port.z - s.z),
      cos = ((s.x - c.port.x) * -Math.sin(c.yaw) + (s.z - c.port.z) * -Math.cos(c.yaw)) / Math.max(d, 1e-3);
    if (d < bd && cos > 0.5) (bd = d), (best = c) /* inside its arc: 60 degrees each way of its facing (outside it, the dead angle) */;
  }
  return best;
}
const infClock = (p) => {
  const b = Math.atan2(-(p.x - pos.x), -(p.z - pos.z)),
    rel = wrapA(TANK.hdg - b),
    h = Math.round(((rel / (Math.PI * 2)) * 12 + 12) % 12) || 12;
  return h + " O'CLOCK";
};
function infStep(dt) {
  const S = INF.S;
  let nearUs = 1e9 /* the least she is ahead of any American squad, toward its objective */;
  for (const s of INF.sq) {
    const live = infAlive(s);
    if (!live.length) continue;
    /* fire: each living man at the enemy he can see */
    const p0 = new THREE.Vector3(s.x, BA.GH(s.x, s.z) + 1.4, s.z);
    const foes = infFoes(s.side, p0, s.reach);
    if (foes.length)
      for (const m of live)
        if (!m.down || s.side === 'jp')
          if (Math.random() < (s.side === 'us' ? s.hit || S.usHit : S.jpHit) * dt * (m.down ? 0.4 : 1)) {
            const f = foes[Math.floor(Math.random() * foes.length)];
            infFell(f);
            if (Math.random() < 0.3) fxAdd(m.m.position.clone().setY(m.m.position.y + 1.3), 0xffc060, 0.2, 0.8, 0.08, 4, true);
          }
    if (s.side === 'jp') {
      /* a counterattack moves on its objective */
      if (s.goals.length && s.gi < s.goals.length) {
        const [gx, gz] = s.goals[s.gi],
          d = Math.hypot(gx - s.x, gz - s.z);
        if (d < 4) s.gi++;
        else {
          s.f = Math.atan2(-(gx - s.x), -(gz - s.z));
          s.x += ((gx - s.x) / d) * S.pace * 1.2 * dt;
          s.z += ((gz - s.z) / d) * S.pace * 1.2 * dt;
        }
      }
      for (const m of live) infPlace(s, m);
      continue;
    }
    /* the Americans: a fire port in reach pins them; the leader calls the tank */
    const pin = !s.crew && infPinnedBy(s) /* the bailed-out crew have no phone to call her on */;
    if (pin) {
      if (!s.pin) {
        INF.call = { p: pin.port.clone(), what: 'MG IN THE BANK' };
        iphSay('INFANTRY (PHONE)', 'TANK, MG IN THE BANK, ' + infClock(pin.port) + ', ' + yWords(Math.max(100, Math.round(pin.port.distanceTo(pos) / 0.9144 / 100) * 100)) + ' - FIRE ON IT');
      }
      s.pin = 1;
      /* the port fells men in its arc */
      for (const m of live) if (Math.random() < S.portHit * dt * (m.down ? 0.3 : 1)) (m.alive = false), (m.m.visible = false), INF.lost++;
      for (const m of live) m.down = true;
    } else {
      if (s.pin) iphSay('INFANTRY (PHONE)', 'TANK, THAT DID IT - WE ARE MOVING');
      s.pin = 0;
      for (const m of live) m.down = false;
      /* by bounds toward the objective */
      if (s.gi < s.goals.length) {
        const [gx, gz] = s.goals[s.gi],
          d = Math.hypot(gx - s.x, gz - s.z);
        if (d < 5) s.gi++;
        else {
          s.f = Math.atan2(-(gx - s.x), -(gz - s.z));
          s.bt += dt;
          const moving = s.bt % ((S.bound / S.pace) * 2) < S.bound / S.pace;
          if (moving) {
            s.x += ((gx - s.x) / d) * S.pace * dt;
            s.z += ((gz - s.z) / d) * S.pace * dt;
          }
        }
      }
    }
    for (const m of live) infPlace(s, m);
    /* how far she is ahead of this squad, toward its objective */
    const g = s.goals[Math.min(s.gi, s.goals.length - 1)] || [s.x, s.z];
    nearUs = Math.min(nearUs, Math.hypot(s.x - g[0], s.z - g[1]) - Math.hypot(pos.x - g[0], pos.z - g[1]));
  }
  /* the tank alone: far ahead of every American squad (when there are any), toward their objectives */
  const us = INF.sq.filter((s) => s.side === 'us' && infAlive(s).length);
  const alone = us.length > 0 && nearUs > S.alone;
  if (alone) INF.aloneT += dt;
  if (typeof EN5 !== 'undefined') EN5.S.rush = alone || !us.length ? (us.length ? S.rushAlone : 70) : 45;
}
/* the commander's fire command on the infantry's target (the gunner's page) */
CMD_ORD.push([
  "GUNNER - HE - THE INFANTRY'S TARGET",
  () => {
    if (!INF.call) return note('NO CALL FROM THE INFANTRY');
    FCMD.T = null;
    Object.assign(FCMD, { on: true, T: INF.call.p.clone(), ammo: 'HE', coax: false, shots: 1, cx: 0, cy: 0, laid: false, burst: 0 });
    G75.call = 'HE';
    iphSay('COMMANDER', 'GUNNER - HE - ' + INF.call.what + ' - FIRE');
    say75('GUNNER', 'IDENTIFIED');
  },
]);
