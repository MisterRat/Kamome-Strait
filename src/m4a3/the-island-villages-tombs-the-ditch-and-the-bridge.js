/* THE ISLAND (PLAN_M4A3_Sherman_Tank 4, 12; T7): the named places of the land west of Camp Buckner, checked against this world's ground
   (the sea is at SEA.Y, -7.97 m: the low ground between it and 0 m is land, the coastal flats and marsh), and what stands there:
     villages      Uezato, Tabaru, Tomari, Nakama: Okinawan houses (low walls, hipped roofs of red tile) in their plots; solid (PHYS)
     tombs         turtle-back tombs on Kagi Ridge's east slope (the enemy's pillboxes in mission 4: their doors are fire ports)
     the ditch     the tank ditch across the open ground below Kagi Ridge: 2.3 m deep with wire, a tank cannot cross it (a solid box,
                   PHYS) until the engineers bridge it (mission 5); a strip drawn on the ground and its spoil bank
     the bridge    the army's coral road north up the neck to Port Ugaki crosses the water on three causeway bridges (the world's
                   own, WORLD.RT); mission 10 is fought at the longest, 540 m (LAND.bridge() finds it)
   The world's own coral walls and windbreaks are the fields' (the battle area). The places in the world (x, z): */
var LAND = {
  P: {
    camp: [13100, 27700],
    beach: [13300, 27250] /* Beach Orange, the east shore */,
    able: [11150, 26800] /* Phase Line Able: the army's site (FS.army 'front') */,
    uezato: [9650, 26650] /* west of the marsh pond */,
    tabaru: [9700, 27500],
    ditch: [9150, 27250] /* its middle; it runs north-south, 500 m, below Kagi Ridge */,
    kagi: [8200, 27000] /* Kagi Ridge's crest */,
    tombs: [8800, 27350],
    tomari: [5700, 27600] /* the grove and the village behind the ridge */,
    hill56: [4900, 29000],
    nakama: [6300, 24700] /* the gun line */,
  },
  built: false,
  ditchS: null /* the ditch's solid (PHYS), dropped when it is bridged */,
  bridged: false,
};
/* an Okinawan house: 8 x 7 m, low plastered walls, a hipped roof of red tile, its stone gate screen (hinpun) in front */
function islHouse() {
  const { part, bx, cyl } = GX;
  return [
    part(bx(8, 2.2, 7), 0xd8cfb8, 0, 1.1, 0),
    part(bx(8.6, 0.3, 7.6), 0x8a5a3a, 0, 2.3, 0) /* the eaves */,
    part(cyl(0.6, 5.6, 1.9, 4), 0xb5543a, 0, 3.4, 0, 0, Math.PI / 4, 0) /* the hipped roof: a square-based pyramid turned square to the walls (7.9 m over the eaves) */,
    part(bx(0.5, 1.6, 3), 0x9a927e, 6.2, 0.8, 0) /* the hinpun */,
  ];
}
/* a turtle-back tomb: a horseshoe of stone round a forecourt, the tomb chamber under its domed roof, the small door */
function islTomb() {
  const { part, bx, sph } = GX,
    ST = 0xbdb39a;
  return [
    part(bx(5, 2, 6), ST, -1.5, 1, 0),
    part(sph(10), ST, -1.5, 2, 0, 0, 0, 0, 2.6, 1.3, 3.0) /* the turtle's back */,
    ...[-1, 1].map((s) => part(bx(0.4, 1.1, 2.5), ST, 3.2, 0.55, s * 2.0)) /* the forecourt's front wall, open in the middle */,
    ...[-1, 1].map((s) => part(bx(4.5, 1.1, 0.4), ST, 1.0, 0.55, s * 3.2)),
    part(bx(0.15, 0.8, 0.7), 0x0b0b0a, 1.0, 0.7, 0) /* the door */,
  ];
}
const islLand = (x, z) => WORLD.hm(x, z) > SEA.Y + 2;
/* build what stands on the island, once (it stays with the world) */
function islBuild() {
  if (LAND.built) return;
  LAND.built = true;
  const acc = new GX.Acc();
  acc.solid = true /* each house is its own solid (PHYS) */;
  let sd = 11;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const village = ([cx, cz], n) => {
    for (let i = 0, k = 0; i < n && k < n * 6; k++) {
      const x = cx + (rnd() - 0.5) * 200,
        z = cz + (rnd() - 0.5) * 160;
      if (!islLand(x, z) || !islLand(x + 5, z + 5) || !islLand(x - 5, z - 5)) continue;
      acc.add(islHouse(), GX.xf(x, WORLD.hm(x, z), z, Math.floor(rnd() * 4) * (Math.PI / 2) + (rnd() - 0.5) * 0.2));
      i++;
    }
  };
  village(LAND.P.uezato, 14);
  village(LAND.P.tabaru, 12);
  village(LAND.P.tomari, 12);
  village(LAND.P.nakama, 8);
  const m = new THREE.Mesh(acc.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(m);
  /* the ditch: a dark strip and its spoil bank, and its solid until it is bridged */
  const [dx, dz] = LAND.P.ditch,
    { part, bx } = GX,
    dP = [];
  for (let i = -10; i < 10; i++) {
    const z = dz + i * 25 + 12.5,
      y = WORLD.hm(dx, z);
    dP.push(part(bx(4.5, 0.05, 25.5), 0x2e2618, dx, y + 0.06, z), part(bx(2.5, 1.0, 25.5), 0x7a6a4c, dx + 3.6, y + 0.4, z) /* the spoil, on the enemy's side */);
  }
  const dm = new THREE.Mesh(new GX.Acc().add(dP, GX.xf(0, 0, 0, 0)).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  dm.userData.surface = false;
  scene.add(dm);
  LAND.ditchM = dm;
  islDitch(true);
}
/* the ditch solid (a box along it), or gone when bridged */
function islDitch(on) {
  if (typeof PHYS === 'undefined' || !PHYS.box) return;
  const [dx, dz] = LAND.P.ditch;
  if (on && !LAND.ditchS) LAND.ditchS = PHYS.box(dx, dz, Math.PI / 2, 250, 2.2, WORLD.hm(dx, dz) + 2.5, 'TANK DITCH') /* 500 m along z, 4.4 m across */;
  if (!on && LAND.ditchS) (PHYS.drop(LAND.ditchS), (LAND.ditchS = null));
  LAND.bridged = !on;
}
/* a tomb used as a pillbox: the tomb, its door the fire port (the caves' rules: EN5) */
function islTombPost(x, z, yaw) {
  const g = en5Mesh(islTomb(), x, BA.GH(x, z), z, yaw),
    port = new THREE.Vector3(x, BA.GH(x, z) + 0.7, z).add(new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(1.0));
  const t = { m: g, lit: null, c: port, r: 1.2, hp: 1e3, hp0: 1e3, type: 'cave', dead: false, s1: 1.0, col: 0xbdb39a, kind: 'cave', y0: g.position.y, side: 'jp' };
  T.push(t);
  const c = { g, t, port, yaw, sup: 0, ft: 0, hits: 0 };
  EN5.caves.push(c);
  return c;
}
/* the coral road's longest bridge on the neck to Port Ugaki: its two ends and its middle (world points), and the road's points */
LAND.bridge = () => {
  const R = WORLD.RT.list().find((r) => r.coral && r.to === 'navjp');
  if (!R) return null;
  let best = null;
  for (let k = 0, s = -1; k <= R.n; k++) {
    const b = k < R.n && !isNaN(R.y[k]);
    if (b && s < 0) s = k;
    if (!b && s >= 0) ((!best || k - s > best[1] - best[0]) && (best = [s, k - 1])), (s = -1);
  }
  if (!best) return null;
  const at = (k) => [R.x[Math.max(0, Math.min(R.n - 1, k))], R.z[Math.max(0, Math.min(R.n - 1, k))]];
  return { R, a: at(best[0]), b: at(best[1]), mid: at((best[0] + best[1]) >> 1), ia: best[0], ib: best[1], at };
};
