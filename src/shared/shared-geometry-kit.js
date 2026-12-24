/* ---------- shared geometry kit ----------
   Models are written as lists of parts (GX.part: shape + colour + position/rotation/scale). A GX.Acc bakes any number of parts, each
   through its own transform, into ONE vertex-coloured geometry = one draw call. The trees, parked aircraft, vehicles, buildings and
   the compound fences all go through this, so a fix here reaches all of them. */
const GX = (() => {
  const M4 = THREE.Matrix4,
    V3 = THREE.Vector3,
    Q = THREE.Quaternion,
    E = THREE.Euler,
    cl = new THREE.Color(),
    WXK = { ground: 11, sea: 12, air: 13, chip: 14, navy: 15, inside: 16 } /* weathering's kinds, as the shader reads them (GX.wx) */;
  const cyl = (a, b, l, n) => new THREE.CylinderGeometry(a, b, l, n || 12),
    bx = (a, b, c) => new THREE.BoxGeometry(a, b, c),
    sph = (n) => new THREE.SphereGeometry(1, n || 12, 8);
  /* hex colour, or c:[r,g,b] floats; rotation in radians (x, y, z); scale defaults to 1 */
  const part = (g, hex, x, y, z, rx, ry, rz, sx, sy, sz) => ({
    g,
    hex,
    src: window.__REC ? new Error().stack.split('\n').slice(2, 5).join(' ') : undefined /* the checker's source lines for each part */,
    m: new M4().compose(
      new V3(x, y, z),
      new Q().setFromEuler(new E(rx || 0, ry || 0, rz || 0)),
      new V3(sx || 1, sy || 1, sz || 1),
    ),
  });
  /* a placement matrix: position, yaw about Y, uniform scale */
  const xf = (x, y, z, yaw, k) =>
    new M4().compose(
      new V3(x, y, z),
      new Q().setFromAxisAngle(new V3(0, 1, 0), yaw || 0),
      new V3(k || 1, k || 1, k || 1),
    );
  /* split a non-indexed geometry's triangles (in halves along their longest edge) until no edge is longer than e, at most 4 times
     over: a camouflaged panel needs vertices for its pattern to land on */
  const subdiv = (g, e) => {
    let p = Array.from(g.attributes.position.array),
      n = Array.from(g.attributes.normal.array);
    for (let pass = 0; pass < 4; pass++) {
      const P2 = [],
        N2 = [];
      let split = false;
      for (let i = 0; i < p.length; i += 9) {
        const v = [0, 1, 2].map((k) => p.slice(i + k * 3, i + k * 3 + 3)),
          w = [0, 1, 2].map((k) => n.slice(i + k * 3, i + k * 3 + 3)),
          L = [0, 1, 2].map((k) => Math.hypot(...v[k].map((c, j) => c - v[(k + 1) % 3][j])));
        const k = L.indexOf(Math.max(...L));
        if (L[k] <= e) {
          P2.push(...v[0], ...v[1], ...v[2]);
          N2.push(...w[0], ...w[1], ...w[2]);
          continue;
        }
        split = true;
        const a = k,
          b = (k + 1) % 3,
          c = (k + 2) % 3,
          m = v[a].map((x, j) => (x + v[b][j]) / 2),
          mn = w[a].map((x, j) => (x + w[b][j]) / 2);
        P2.push(...v[a], ...m, ...v[c], ...m, ...v[b], ...v[c]);
        N2.push(...w[a], ...mn, ...w[c], ...mn, ...w[b], ...w[c]);
      }
      p = P2;
      n = N2;
      if (!split) break;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  };
  class Acc {
    constructor() {
      this.p = [];
      this.n = [];
      this.c = [];
      this.w = null /* the weathering attribute (GX.wx), made when the first weathered part comes */;
    }
    add(parts, T) {
      /* the connectivity checker (tools/connectivity.py) sets window.__REC before load: every part list built is recorded with its caller */
      if (window.__REC && parts.length > 1) {
        const r = { parts, T: T ? T.clone() : null, at: new Error().stack.split('\n').slice(2, 6).join(' | ') };
        window.__REC.push(r);
        (this.recs || (this.recs = [])).push(r);
      }
      const kd = parts.keel; /* a fitted ship: her hull below the waterline (model y < 0) deepened to her real draught (GX.fit) */
      for (const q of parts) {
        const g = q.g.index ? q.g.toNonIndexed() : q.g.clone();
        if (kd) {
          if (q.m) g.applyMatrix4(q.m);
          const p = g.attributes.position.array;
          for (let i = 1; i < p.length; i += 3) if (p[i] < -kd.c) p[i] = -kd.c + (p[i] + kd.c) * kd.k; /* the top kd.c metres stay as built */
          g.computeVertexNormals();
          if (T) g.applyMatrix4(T);
        } else {
          const m = q.m && T ? new M4().multiplyMatrices(T, q.m) : q.m || T;
          if (m) g.applyMatrix4(m);
        }
        if (q.c) cl.setRGB(q.c[0], q.c[1], q.c[2]);
        else if (!q.vc) cl.setHex(q.hex);
        if (q.cf && q.cfE) subdiv(g, q.cfE);
        const p = g.attributes.position.array,
          n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) {
          this.p.push(p[i]);
          this.n.push(n[i]);
        }
        if (q.cf) {
          /* a painted pattern (camouflage): colour per vertex from its position in the model's own frame (q.cf(x, y, z) -> hex) */
          const iT = T ? new M4().copy(T).invert() : null,
            v = new V3();
          for (let i = 0; i < p.length; i += 3) {
            v.set(p[i], p[i + 1], p[i + 2]);
            if (iT) v.applyMatrix4(iT);
            cl.setHex(q.cf(v.x, v.y, v.z));
            this.c.push(cl.r, cl.g, cl.b);
          }
        } else if (q.vc) {
          /* a part that carries its own colours (q.vc: its geometry's colour attribute, e.g. a copy of the player's aircraft, P51DISP) */
          const c = g.attributes.color.array;
          for (let i = 0; i < p.length; i++) this.c.push(c[i]);
        } else for (let i = 0; i < p.length; i += 3) this.c.push(cl.r, cl.g, cl.b);
        /* weathering (GX.wx): each corner's place in the model's own frame (plus the part's offset there) and the kind, for the
           shader's dust, grime and streaks; corners of parts that are not weathered carry kind 0 */
        const wk = q.wx ? WXK[q.wx] || 0 : 0;
        if (wk && !this.w) this.w = new Array(((this.p.length - p.length) / 3) * 4).fill(0);
        if (this.w) {
          if (wk) {
            const inv = T ? new M4().copy(T).invert() : null,
              v = new V3(),
              o = q.wxO || [0, 0, 0];
            for (let i = 0; i < p.length; i += 3) {
              v.set(p[i], p[i + 1], p[i + 2]);
              if (inv) v.applyMatrix4(inv);
              this.w.push(v.x + o[0], v.y + o[1], v.z + o[2], wk);
            }
          } else for (let i = 0; i < p.length; i += 3) this.w.push(0, 0, 0, 0);
        }
        g.dispose();
      }
      return this;
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      if (this.recs) {
        /* the checker assembles multi-mesh models from these: a later move of the geometry (translate, scale) moves its records too */
        g.userData.recs = this.recs.map((r) => ({ ...r }));
        const own = g.applyMatrix4;
        g.applyMatrix4 = function (m) {
          for (const r of this.userData.recs) r.T = r.T ? new M4().multiplyMatrices(m, r.T) : m.clone();
          return own.call(this, m);
        };
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      if (this.w) g.setAttribute('wxa', new THREE.Float32BufferAttribute(this.w, 4));
      g.computeBoundingSphere();
      return g;
    }
  }
  /* REAL SIZE: fit a model (nose along +x, ground or waterline at y = 0) to the type it stands for.
     real = { L, W, H, D }: length, width (beam), height and, for a ship, draught, in metres. L and W are measured on the body, without
     aerials, masts and other thin parts (footprint under 0.15 m); H null keeps the model's proportion (scaled with the length).
     fitM gives the scale matrix (so a family of models can share one: the trucks on one chassis), fit applies it and, with D, sets
     the hull depth below the waterline (parts.keel, applied when baked). The blueprint tool checks the results (Blueprints/). */
  const body = (P, M) => {
    const b = new THREE.Box3(),
      t = new THREE.Box3(),
      I = new M4();
    for (const q of P) {
      if (!q.g.boundingBox) q.g.computeBoundingBox();
      t.copy(q.g.boundingBox).applyMatrix4(q.m || I);
      if (M) t.applyMatrix4(M);
      if (Math.max(t.max.x - t.min.x, t.max.z - t.min.z) < 0.15) continue;
      b.union(t);
    }
    return b;
  };
  const fitM = (P, r) => {
    const b = body(P),
      kl = r.L / (b.max.x - b.min.x);
    return new M4().makeScale(kl, r.H ? r.H / (b.max.y - Math.max(0, b.min.y)) : kl, r.W / (b.max.z - b.min.z));
  };
  const fit = (P, r, M) => {
    M = M || fitM(P, r);
    const out = P.map((q) => ({ ...q, m: new M4().multiplyMatrices(M, q.m || new M4()) }));
    if (r && r.D) {
      const k = body(out).min.y;
      if (k < -0.6) out.keel = { c: 0.5, k: (r.D - 0.5) / (-k - 0.5) };
    }
    return out;
  };
  /* a distant form by vertex clustering: every corner moves to the average of the corners in its cell (cell metres), and the
     triangles that collapse go; colours and normals averaged per cell. For a model built from many pieces with no single
     detail setting (the P-51); colours are kept apart (a corner merges only with corners of its own colour). A builder with one (the Ki-84's far) uses that instead. g: unindexed, with colour. */
  const thin = (g, cell) => {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array,
      c = g.attributes.color.array,
      key = new Int32Array(p.length / 3),
      ids = new Map(),
      S = [];
    for (let i = 0; i < key.length; i++) {
      const k =
        Math.floor(p[i * 3] / cell) + ',' + Math.floor(p[i * 3 + 1] / cell) + ',' + Math.floor(p[i * 3 + 2] / cell) + ',' + Math.round(c[i * 3] * 31) + ',' + Math.round(c[i * 3 + 1] * 31) + ',' + Math.round(c[i * 3 + 2] * 31) /* corners of different colours never merge: no smeared paint */;
      let id = ids.get(k);
      if (id === undefined) ids.set(k, (id = S.length)), S.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const s = S[id];
      for (let a = 0; a < 3; a++) (s[a] += p[i * 3 + a]), (s[3 + a] += n[i * 3 + a]), (s[6 + a] += c[i * 3 + a]);
      s[9]++;
      key[i] = id;
    }
    const P = [],
      N = [],
      C = [];
    for (let t = 0; t < key.length; t += 3) {
      const a = key[t],
        b = key[t + 1],
        d = key[t + 2];
      if (a === b || b === d || a === d) continue;
      for (const id of [a, b, d]) {
        const s = S[id],
          k = s[9],
          l = Math.hypot(s[3], s[4], s[5]) || 1;
        P.push(s[0] / k, s[1] / k, s[2] / k);
        N.push(s[3] / l, s[4] / l, s[5] / l);
        C.push(s[6] / k, s[7] / k, s[8] / k);
      }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    o.computeBoundingSphere();
    return o;
  };
  /* a vessel's or vehicle's distant form, swapped in by itself: the mesh's own geometry thinned (cells of cell metres), drawn
     beyond at metres from the camera (the swap is made as it is drawn, so it holds for every view). The mesh stays the same
     object (the code that moves, sinks or claims it is untouched); one marked m.userData.player (the player's own) keeps its near
     form. A mesh without vertex colours is left as it is. */
  const FARS = new WeakMap() /* a geometry's distant form, made once for all its copies */;
  /* metres as seen through a sight: 1 at the ordinary 65 degree view and any wider one, less through a glass (a 6 power sight about 1/6),
     so what a sight or the periscope brings near keeps its near form for as much further off */
  const TAN65 = Math.tan((65 * Math.PI) / 360),
    glass = (c) => (c.isPerspectiveCamera ? Math.min(1, Math.tan((c.fov * Math.PI) / 360) / TAN65) : 1);
  const far = (m, cell, at, ready) => {
    const near = m.geometry;
    if (!ready && (!near || !near.attributes.position || !near.attributes.position.count || !near.attributes.color || !near.attributes.normal)) return m; /* empty (its model comes later) or not vertex coloured */
    /* ready: a distant geometry the model's own builder made (the Ki-84's far) */
    const f = ready || FARS.get(near) || (FARS.set(near, thin(near.index ? near.toNonIndexed() : near, cell)), FARS.get(near)),
      d2 = (at || 1000) * (at || 1000),
      wp = new V3();
    m.userData.near = near;
    m.userData.far = f;
    m.onBeforeRender = (r, s, c) => {
      const k = glass(c),
        g = !m.userData.player && m.getWorldPosition(wp).distanceToSquared(c.position) * k * k > d2 ? f : near;
      if (m.geometry !== g) m.geometry = g;
    };
    return m;
  };
  /* WEATHERING (the user's: every vehicle not already weathered). A vehicle's parts are tagged with their kind (GX.wx: 'ground',
     'sea', 'air'; MODELS tags its vehicles itself, MODELS_WX); the Acc bakes each corner's place in the model's own frame and the kind
     into the geometry ('wxa'), and its material's shader (the patch below) paints, from that place, so it is the same on every copy, in every simulator and on the blueprints:
       every kind   a slow mottle in the paint (faded and patched), fine vertical streaks (rain and oil running down);
       ground       the dust and dried mud of the island's roads thick on the running gear and the lower hull, fading by 1.8 m, in
                    patches; pale dust patches higher up;
       sea          rust bleeding down in streaks, grime along the waterline (y = 0), the mottle at a ship's scale;
       air          the mottle and streaks only, lighter.
       chip         a hard-used Japanese navy aircraft (the Betty): the air's mottle and streaks heavier, the green faded paler on its
                    upper faces by the sun, and its green paint chipped to the bare aluminium under it, in clusters, most on the upper
                    faces near the centre line (the wing roots and walkways, where the crew climbed) and thinning out along the wings.
                    Only the green chips: the glass, the grey belly and the markings keep their colour.
       navy         a warship long at sea (the submarines and their tender): the paint faded in broad, soft patches; on the upright
                    faces salt dried in pale runs (more higher up) and rust weeping down in thin streaks of uneven length, from
                    scattered places, not in rows; rust spots; grime and growth along the waterline (y = 0), the hull darker below it.
                    The fine work fades out with distance before it is smaller than a pixel.
       inside       a boat's insides after a war patrol (Roncador's compartments; the model's frame has the waterline at y = 0, her
                    decks 2.8 m below it, the conning tower's 0.9 m above): the white enamel yellowed by smoke and cooking, more
                    overhead; grime and kick marks low on everything upright; the sweat of a closed boat dried in faint runs, rust
                    weeping from a few places; paint worn through to the dark metal in small chips; the deck worn pale down the
                    passage (|z| < 0.7) and darker outboard, its tiles' seams; in the engine rooms (x -29.7 to -8.5) oil and soot on
                    everything, the deck plates' seams and the oil on them.
     Nothing changes for what is not tagged: its corners carry kind 0, and a geometry with no weathered part has no 'wxa' and its
     material is never touched. The PCE-842, the PT boat and the P-51 have their own weathering and are not tagged. */
  const wx = (P, kind, off) => {
    for (const q of P) if (q && !q.wx) (q.wx = kind), off && (q.wxO = off);
    return P;
  };
  /* the shader: a vertex-colour material is given it the first time it draws a geometry that carries 'wxa' (its onBeforeCompile;
     every mesh's onBeforeRender looks), so no other shader changes and a shared material on unweathered geometry reads kind 0 */
  {
    const PARS = `varying vec4 vWx;

float wxH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float wxN(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wxH(i), wxH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(wxH(i + vec3(0.0, 1.0, 0.0)), wxH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(wxH(i + vec3(0.0, 0.0, 1.0)), wxH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(wxH(i + vec3(0.0, 1.0, 1.0)), wxH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
`,
      FRAG = `
if (vWx.w > 10.5) {
  vec3 p = vWx.xyz;
  vec3 c = diffuseColor.rgb;
  /* the face's slope in the model's frame (from the place's screen derivatives): streaks and rust run down the upright faces only;
     dust lies on the flat ones */
  vec3 wn = normalize(cross(dFdx(p), dFdy(p)));
  float wv = 1.0 - abs(wn.y);
  float px = length(fwidth(p)) /* metres a pixel: fine detail fades out before it is smaller than a pixel (no shimmer, no squares) */;
  if (vWx.w < 11.5) {
    c *= 0.8 + 0.34 * (wxN(p * 0.9) * 0.6 + wxN(p * 3.1) * 0.4);
    c *= 1.0 - 0.2 * wv * smoothstep(0.55, 0.85, wxN(vec3(p.x * 7.0, p.y * 0.35, p.z * 7.0)));
    float d = smoothstep(1.8, 0.15, p.y) * (0.45 + 0.55 * wxN(p * 1.7));
    c = mix(c, vec3(0.5, 0.43, 0.31), 0.75 * d);
    c = mix(c, vec3(0.58, 0.52, 0.4), (0.15 + 0.3 * (1.0 - wv)) * smoothstep(0.62, 0.9, wxN(p * 0.45 + 7.0)));
  } else if (vWx.w < 12.5) {
    vec3 q = p * 0.25;
    c *= 0.84 + 0.3 * (wxN(q * 0.9) * 0.6 + wxN(q * 3.1) * 0.4);
    c = mix(c, vec3(0.42, 0.24, 0.12), 0.5 * wv * smoothstep(0.6, 0.85, wxN(vec3(p.x * 1.6, p.y * 0.12, p.z * 1.6))));
    c = mix(c, vec3(0.2, 0.19, 0.15), 0.5 * smoothstep(2.0, 0.0, abs(p.y)) * (0.5 + 0.5 * wxN(p * 0.7)));
  } else if (vWx.w < 13.5) {
    c *= 0.88 + 0.22 * (wxN(p * 0.9) * 0.6 + wxN(p * 3.1) * 0.4);
    c *= 1.0 - 0.1 * wv * smoothstep(0.55, 0.85, wxN(vec3(p.x * 7.0, p.y * 0.35, p.z * 7.0)));
  } else if (vWx.w < 14.5) {
    bool green = c.g > c.r * 1.08 && c.g > c.b * 1.12;
    float up = clamp(wn.y, 0.0, 1.0);
    c *= 0.84 + 0.3 * (wxN(p * 0.9) * 0.6 + wxN(p * 3.1) * 0.4);
    c *= 1.0 - 0.16 * wv * smoothstep(0.5, 0.85, wxN(vec3(p.x * 7.0, p.y * 0.35, p.z * 7.0)));
    if (green) {
      c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.05, 1.08, 0.95), 0.3 * up * smoothstep(0.35, 0.75, wxN(p * 0.5 + 11.0))) /* sun-faded */;
      float root = smoothstep(7.0, 1.5, abs(p.z)) * (0.5 + 0.5 * up) + 0.25 * up;
      float zone = wxN(p * 0.7 + 3.0);
      float n = wxN(p * 9.0) * 0.55 + wxN(p * 26.0) * 0.45;
      float chip = smoothstep(0.85, 0.87, n + 0.24 * zone * root) * (1.0 - smoothstep(0.25, 0.6, px * 9.0));
      c = mix(c, vec3(0.5, 0.52, 0.52) * (0.85 + 0.2 * wxN(p * 40.0)), chip);
    }
  } else if (vWx.w > 15.5) {
    float up = clamp(wn.y, 0.0, 1.0);
    float hd = p.y < -0.6 ? p.y + 2.8 : p.y - 0.9 /* above the deck he stands on */;
    float fade = 1.0 - smoothstep(0.25, 0.6, px * 4.0);
    c *= 0.9 + 0.14 * (wxN(p * 1.1) * 0.6 + wxN(p * 3.7) * 0.4);
    c = mix(c, c * vec3(1.0, 0.93, 0.8), 0.28 * smoothstep(0.9, 2.8, hd)) /* smoke and cooking, overhead */;
    c *= 1.0 - 0.34 * wv * smoothstep(0.5, 0.0, hd) * (0.45 + 0.55 * wxN(p * 6.0)) /* grime and kick marks low down */;
    float run = wv * smoothstep(0.6, 0.86, wxN(vec3(p.x * 6.0, p.y * 0.5, p.z * 6.0)));
    c = mix(c, c * vec3(0.84, 0.78, 0.66), 0.35 * run * fade) /* the sweat dried in runs */;
    float rs = wv * smoothstep(0.74, 0.86, wxN(vec3(p.x * 9.0, p.y * 0.3, p.z * 9.0) + 5.0)) * smoothstep(0.5, 0.72, wxN(p * 0.8 + 2.0));
    c = mix(c, vec3(0.45, 0.28, 0.15), 0.5 * rs * fade) /* rust weeping */;
    float er = smoothstep(-30.0, -29.5, p.x) * smoothstep(-8.0, -8.6, p.x) /* the engine rooms */;
    if (up > 0.7 && hd < 0.12) {
      float path = smoothstep(0.75, 0.3, abs(p.z));
      c = mix(c, c * 1.22 + 0.025, 0.4 * path * (0.4 + 0.6 * wxN(vec3(p.x * 14.0, 0.0, p.z * 30.0))) * fade) /* worn pale down the passage */;
      c *= 1.0 - 0.25 * smoothstep(0.8, 1.6, abs(p.z)) * (0.5 + 0.5 * wxN(p * 2.0));
      vec2 tl = er > 0.5 ? vec2(1.2, 0.6) : vec2(0.23, 0.23) /* 9 in tiles */;
      vec2 gq = abs(fract(p.xz / tl + 0.5) - 0.5) * tl;
      c *= 1.0 - (er > 0.5 ? 0.3 : 0.13) * (1.0 - smoothstep(0.003, 0.008, min(gq.x, gq.y))) * fade /* the tiles' and the plates' seams */;
      c = mix(c, vec3(0.08, 0.07, 0.05), 0.5 * er * smoothstep(0.55, 0.8, wxN(p * 1.3 + 6.0))) /* oil standing on the plates */;
    }
    c = mix(c, vec3(0.13, 0.12, 0.1), er * (0.14 + 0.22 * smoothstep(0.5, 0.8, wxN(p * 2.0 + 3.0)))) /* oil and soot */;
    float chip = smoothstep(0.88, 0.9, wxN(p * 22.0) * 0.6 + wxN(p * 7.0) * 0.4 + 0.08 * up) * (1.0 - smoothstep(0.25, 0.6, px * 22.0));
    c = mix(c, vec3(0.24, 0.24, 0.23), 0.65 * chip) /* worn to the metal */;
  } else {
    vec3 q = p * 0.25;
    c *= 0.9 + 0.16 * (wxN(q * 0.9) * 0.7 + wxN(q * 2.0) * 0.3);
    c *= 1.0 + 0.06 * (wxN(p * 1.3) - 0.5) * (1.0 - smoothstep(0.25, 0.6, px * 1.3));
    float fade = 1.0 - smoothstep(0.25, 0.6, px * 2.5);
    float drip = wv * smoothstep(0.6, 0.85, wxN(vec3(p.x * 1.8, p.y * 0.22, p.z * 1.8) + 2.0)) * smoothstep(-0.5, 3.0, p.y);
    c = mix(c, vec3(0.78, 0.78, 0.74), 0.16 * drip * fade) /* salt dried in runs */;
    float thin = smoothstep(0.68, 0.84, wxN(vec3(p.x * 2.6, p.y * 0.1, p.z * 2.6)));
    float len = smoothstep(0.35, 0.62, wxN(vec3(p.x * 0.9, p.y * 0.45, p.z * 0.9) + 9.0));
    vec3 rc = mix(vec3(0.42, 0.24, 0.12), vec3(0.56, 0.36, 0.2), wxN(p * 3.0));
    c = mix(c, rc, 0.55 * wv * thin * len * fade) /* rust weeping down */;
    c = mix(c, vec3(0.38, 0.23, 0.13), 0.55 * smoothstep(0.86, 0.9, wxN(p * 5.0 + 4.0)) * (1.0 - smoothstep(0.25, 0.6, px * 5.0)));
    float wl = smoothstep(1.0, 0.0, abs(p.y - 0.15)) * (0.45 + 0.55 * wxN(p * 0.8));
    c = mix(c, vec3(0.19, 0.21, 0.15), 0.55 * wl);
    c *= mix(1.0, 0.78, smoothstep(0.0, -1.2, p.y));
  }
  diffuseColor.rgb = c;
}
`;
    const patch = (m) => {
      if (!m || m.userData.wx || !m.vertexColors || m.isShaderMaterial) return;
      m.userData.wx = true;
      m.extensions = Object.assign(m.extensions || {}, { derivatives: true }) /* the face's slope (dFdx, dFdy) */;
      const prev = m.onBeforeCompile,
        key = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev.call(m, sh, r);
        sh.vertexShader = sh.vertexShader
          .replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute vec4 wxa;\nvarying vec4 vWx;')
          .replace('#include <color_vertex>', '#include <color_vertex>\nvWx = wxa;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', '#include <color_pars_fragment>\n' + PARS).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG);
      };
      m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|wx';
      m.needsUpdate = true;
    };
    THREE.Mesh.prototype.onBeforeRender = function (r, sc, cam, geo, mat) {
      if (geo && geo.attributes.wxa && mat && !mat.userData.wx) Array.isArray(mat) ? mat.forEach(patch) : patch(mat);
    };
  }
  return { M4, V3, Q, E, cyl, bx, sph, part, xf, Acc, body, fitM, fit, thin, far, wx };
})();
