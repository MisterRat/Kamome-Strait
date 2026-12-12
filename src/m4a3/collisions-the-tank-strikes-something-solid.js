/* COLLISIONS, the M4A3: her solid body for the collision layer (PHYS). Something solid ahead of her (or astern, backing) stops her
   (a building, a vehicle, a parked aircraft, a tower); what she drives into takes the blow (PHYS: a light vehicle rammed is
   wrecked). The coral walls are solid the same way (CORAL.mesh), the battle area's included. Something within about 70 degrees of her
   nose (or of her tail, backing) stops her and she is eased back off it; touching it beside her she can still slide along it. A coral
   wall gives way to her (CORAL.breach): struck at more than 2 m/s, or pushed for a moment with the accelerator down. */
SIMS.add({
  id: 'm4a3',
  body: () =>
    TANK.mesh
      ? {
          o: TANK.mesh,
          m: 31600,
          name: 'M4A3',
          D: 2,
          hit: (o, info) => tankBump(info, true),
          touch: (o, info) => tankBump(info, false),
        }
      : null,
});
/* WHAT SHE ROLLS OVER (the user's, 2026-12-12: "a tank would go over the peg, the tent, people, a jeep... bad driving should leave a
   trail of wreckage and affect my score badly if the damage is to friendlies"). 31.6 tons crushes what is small or light: it is
   flattened where it stood (the wreckage stays), she is slowed a little and goes on. What still stops her: buildings, tanks, the
   heavy and the big. CRUSH.S: the sizes, the slowing and the score's deductions, in one place.
     kit   scenery up to S.kitH high and S.kitW long: tents and their pegs, dumps, crates, revetments' sandbags, parked trucks
     veh   a light vehicle (a target of S.vehM kg or less, not a tank): a jeep, a truck; the AFLD's moving jeeps and trucks
     gun   an anti-tank gun (the 47 mm): overrun
     man   a man: the squads' (friendly or enemy) and the camp's and airfields' ground crew
   Friendly: one of ours (a target on our side), or anything at one of our sites (the army's and the navy's): each deducts from the
   mission's or the drill's score (S.pen a piece) and is listed in the debrief. */
var CRUSH = {
  S: { kitH: 4.5, kitW: 12, vehM: 8000, treeR: 0.42 /* a trunk up to about 80 cm across (the big pines' stop her) */, slow: { kit: 0.9, veh: 0.7, gun: 0.75, man: 1, tree: 0.8 }, pen: { man: 30, veh: 15, gun: 15, kit: 4 } },
  ev: [] /* [WT, kind, friendly] */,
  undo: [] /* how to put back each thing she ran over (crushRestore: a new mission) */,
};
/* what kind of thing a solid is to her: 'kit', 'veh', 'gun', 'man', or null (it stops her) */
function crushKind(o) {
  const S = CRUSH.S,
    t = o && o.t;
  if (!o) return null;
  if (t) {
    if (t.dead || t.type === 'tank' || t.type === 'ship' || t.type === 'cave') return null;
    if (t.type === 'man') return 'man';
    if (t.type === 'gun') return 'gun';
    if ((t.kind === 'veh' || t.mov) && (o.m || 5000) <= S.vehM) return 'veh';
    return null;
  }
  if (o.scen && o.kind === 'scenery' && o.h != null && o.h <= S.kitH && o.w <= S.kitW) return 'kit';
  if (o.kind === 'tree' && o.prims && o.prims[0] && o.prims[0].cap && o.prims[0].r <= S.treeR && typeof TFELL !== 'undefined') return 'tree' /* pushed over: it stays down until the next mission (TFELL) */;
  return null;
}
/* at one of our sites (the army's, the navy's) */
const crushOurs = (x, z) =>
  typeof FS !== 'undefined' &&
  [...(FS.army || []), ...(FS.nav || []).filter((s) => s.navy && s.navy !== 'jp')].some((s) => Math.hypot(x - s.O.x, z - s.O.z) < (s.R || 300));
/* flatten a merged scenery item where it stands (its stretch of the model squashed to a tenth of its height) */
function crushFlat(o) {
  const g = o.o && o.o.geometry;
  if (!g || !o.rng) return;
  const A = g.attributes.position.array,
    [a, b] = o.rng;
  CRUSH.undo.push({ scen: o, ys: A.slice(a, b) });
  let y0 = Infinity;
  for (let i = a + 1; i < b; i += 3) y0 = Math.min(y0, A[i]);
  for (let i = a + 1; i < b; i += 3) A[i] = y0 + (A[i] - y0) * 0.1;
  g.attributes.position.needsUpdate = true;
}
/* she goes over it */
function crush(kind, p, friendly, what) {
  DRV.v *= CRUSH.S.slow[kind];
  CRUSH.ev.push([WT, kind, friendly]);
  if (kind !== 'man') {
    SND.burst(420, 140, 0.35, 0.5, 1, 'lowpass') /* the crunch */;
    for (let i = 0; i < 4; i++) fxAdd(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 3)), 0x8a7f68, 1.2, 4, 1.8, 0.8, false);
  }
  const W = { man: 'ONE OF OUR MEN', veh: 'OUR VEHICLE', gun: 'OUR GUN', kit: 'OUR EQUIPMENT' };
  note(friendly ? 'YOU RAN OVER ' + (what || W[kind]) + ' (FRIENDLY)' : kind === 'gun' ? 'OVERRAN THE GUN' : kind === 'veh' ? 'CRUSHED: ' + (what || 'VEHICLE') : kind === 'man' ? 'RAN HIM DOWN' : 'CRUSHED');
}
/* a solid she has driven into: crushed if it is small enough (true), else false */
function crushSolid(o, info) {
  const k = crushKind(o);
  if (!k) return false;
  const p = info.p || (o.at && o.at.p) || pos.clone();
  if (k === 'tree') {
    const f = o.prims[0].cap[0],
      sg = DRV.v < 0 ? -1 : 1;
    TFELL.fell(f.x, f.z, -Math.sin(TANK.hdg) * sg, -Math.cos(TANK.hdg) * sg) /* over the way she pushed it */;
    PHYS.unfield(o);
    DRV.v *= CRUSH.S.slow.tree;
    SND.burst(260, 90, 0.5, 0.45, 1, 'lowpass') /* the trunk going */;
    return true;
  }
  if (o.t) {
    const t = o.t,
      friendly = t.side === 'us' || (t.side !== 'jp' && crushOurs(p.x, p.z)) /* ours, or at one of our sites */;
    /* run over, not blown up: squashed where it stood (a man: gone), no explosion */
    CRUSH.undo.push({ t, sy: t.m.scale.y, y: t.m.position.y, vis: t.m.visible, hp: t.hp });
    t.hp = 0;
    t.dead = true;
    if (t.side !== 'us' && typeof killed !== 'undefined') killed++;
    if (k === 'man') t.m.visible = false;
    else (t.m.scale.y = 0.25), (t.m.position.y -= (t.s1 || 1.5) * 0.3);
    crush(k, p, friendly);
  } else {
    if (PHYS.drop) PHYS.drop(o);
    crushFlat(o);
    crush(k, p, crushOurs(p.x, p.z));
  }
  return true;
}
/* the airfields' and the camp's movers (AFLD: jeeps, trucks, the ground crew): not solids, so each frame, under her tracks */
function crushMovers() {
  if (typeof AFLD === 'undefined' || !TANK.mesh) return;
  const fx = -Math.sin(TANK.hdg),
    fz = -Math.cos(TANK.hdg),
    under = (x, z, hl, r) => {
      const dx = x - pos.x,
        dz = z - pos.z;
      return Math.abs(dx) < 12 && Math.abs(dz) < 12 && Math.abs(dx * fx + dz * fz) < 3.1 + hl && Math.abs(dx * fz - dz * fx) < 1.5 + r;
    };
  /* the squads' men (both sides) and the tank-hunters: not solids either */
  if (Math.abs(DRV.v) > 0.3 && typeof INF !== 'undefined')
    for (const sq of INF.sq)
      for (const m of infAlive(sq))
        if (under(m.m.position.x, m.m.position.z, 0.3, 0.3)) {
          /* down where he stood (not the wreck's blast, killT) */
          if (m.t) (m.t.hp = 0), (m.t.dead = true), (m.m.visible = false), sq.side === 'us' ? INF.lost++ : typeof killed !== 'undefined' && killed++;
          else infFell(m);
          crush('man', m.m.position.clone(), sq.side === 'us');
        }
  if (Math.abs(DRV.v) > 0.3 && typeof EN5 !== 'undefined')
    for (const e of EN5.men) if (!e.t.dead && e.st !== 'done' && under(e.g.position.x, e.g.position.z, 0.3, 0.3)) infFell({ hunter: e }), crush('man', e.g.position.clone(), false);
  for (let i = AFLD.a.length - 1; i >= 0; i--) {
    const o = AFLD.a[i];
    if (!o.m || (AFLD.rp && (o === AFLD.rp.pl || o === AFLD.rp.man)) || o.kind === 'plane' || o.kind === 'ship') continue;
    if (!under(o.x, o.z, o.hl || 0.3, o.r || 0.3)) continue;
    const man = o.kind === 'walk';
    CRUSH.undo.push({ afld: o, sy: o.m.scale.y, y: o.m.position.y });
    AFLD.a.splice(i, 1);
    if (COLL.remove) COLL.remove(o);
    if (man) o.m.visible = false;
    else (o.m.scale.y = 0.25), (o.m.position.y -= 0.2);
    crush(man ? 'man' : 'veh', new THREE.Vector3(o.x, o.m.position.y, o.z), crushOurs(o.x, o.z), man ? null : 'OUR JEEP');
  }
}
HOOKS.tick.push(() => SIMS.cur && SIMS.cur.id === 'm4a3' && started && !paused && crushMovers());
/* a new mission: everything she ran over stands again (the trees: TFELL.clear) - what is still in the world; a mission's own enemies
   are cleared away by the mission */
function crushRestore() {
  const inScene = (m) => {
    while (m && m.parent) m = m.parent;
    return m === scene;
  };
  for (const u of CRUSH.undo.reverse()) {
    if (u.scen) {
      const s = u.scen,
        g = s.o && s.o.geometry;
      if (!g || !inScene(s.o)) continue;
      g.attributes.position.array.set(u.ys, s.rng[0]);
      g.attributes.position.needsUpdate = true;
      if (PHYS.solid) PHYS.solid(s);
    } else if (u.t) {
      const t = u.t;
      if (!T.includes(t) || !inScene(t.m)) continue;
      t.dead = false;
      t.hp = t.hp0 || u.hp || 1;
      t.m.scale.y = u.sy;
      t.m.position.y = u.y;
      t.m.visible = u.vis;
      if (PHYS.retarget) PHYS.retarget(t);
    } else if (u.afld) {
      const o = u.afld;
      o.m.visible = true;
      o.m.scale.y = u.sy;
      o.m.position.y = u.y;
      if (!AFLD.a.includes(o)) AFLD.a.push(o), COLL.add(o);
    }
  }
  CRUSH.undo.length = 0;
  CRUSH.ev.length = 0;
}
/* the deductions since t0 (game seconds): [points, lines] for the debrief */
function crushPen(t0) {
  const n = { man: 0, veh: 0, gun: 0, kit: 0 };
  for (const [t, k, f] of CRUSH.ev) if (f && t >= t0) n[k]++;
  const P = CRUSH.S.pen,
    pts = n.man * P.man + (n.veh + n.gun) * P.veh + n.kit * P.kit,
    L = [];
  if (n.man) L.push('Friendly: ' + n.man + (n.man > 1 ? ' men' : ' man') + ' run over (-' + n.man * P.man + ')');
  if (n.veh + n.gun) L.push('Friendly: ' + (n.veh + n.gun) + ' vehicle' + (n.veh + n.gun > 1 ? 's' : '') + ' crushed (-' + (n.veh + n.gun) * P.veh + ')');
  if (n.kit) L.push('Friendly: ' + n.kit + ' piece' + (n.kit > 1 ? 's' : '') + ' of equipment crushed (-' + n.kit * P.kit + ')');
  return [pts, L];
}
SIMS.add({ id: 'm4a3', drillPenalty: (D) => crushPen(WT - (D.t || 0)) });
function tankBump(info, first) {
  if (!info.p) return;
  if (crushSolid(info.other, info)) return /* she goes over it */;
  const fx = -Math.sin(TANK.hdg),
    fz = -Math.cos(TANK.hdg),
    dx = info.p.x - pos.x,
    dz = info.p.z - pos.z,
    l = Math.hypot(dx, dz) || 1,
    ahead = (dx * fx + dz * fz) / l;
  if ((ahead > 0.3 && DRV.v > 0) || (ahead < -0.3 && DRV.v < 0)) {
    /* a coral wall gives (the user's, 2026-12-03): 31.6 t at walking pace or more breaks a dry-stone wall of coral blocks 1-1.5 m
       high open, a gap about 4 m wide, and she goes on, slowed; driven slowly against it she pushes, and after about a second and a
       half of the engine against it (the accelerator well down) it goes */
    if (info.name === 'WALL' && typeof CORAL !== 'undefined' && CORAL.breach) {
      const hard = Math.abs(DRV.v) > 2 || (TANK.pushN = (first ? 0 : TANK.pushN || 0) + 1) > 90 * Math.max(0.4, 1 - Math.abs(DRV.thr || 0));
      if (hard && CORAL.breach(info.p, 4.2)) {
        TANK.pushN = 0;
        DRV.v *= 0.45;
        DRV.walls = (DRV.walls || 0) + 1;
        SND.boom(info.p, 0.5);
        for (let i = 0; i < 8; i++) fxAdd(info.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0.6 + Math.random(), (Math.random() - 0.5) * 4)), 0xc8bfa8, 1.5, 6, 2.5, 0.9, false);
        note('THROUGH THE WALL');
        return;
      }
      if (!hard && DRV.thr > 0.3) {
        DRV.v = 0;
        return;
      }
    }
    if (first && Math.abs(DRV.v) > 1) note('COLLISION - ' + (info.name || 'OBSTACLE')), (DRV.hits = (DRV.hits || 0) + 1) /* counted for the drills */;
    DRV.v = 0;
    pos.x -= (dx / l) * 0.03;
    pos.z -= (dz / l) * 0.03;
  }
}
