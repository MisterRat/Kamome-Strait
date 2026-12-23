/* ---------- matrices made again only when a thing has moved ----------
   three.js composes the matrix of every object that has matrixAutoUpdate on, and multiplies it into the world, every frame, moved or
   not: some 2,000 objects a frame here, most of them standing still (parked aircraft's parts, moored boats' fittings, idle crews).
   Here each object keeps the place, turn and size its matrix was last made from. If all ten numbers are the same nothing is made, and
   its children are left alone too unless they have moved themselves. The matrices come out the same to the last bit.
   What else makes one afresh: updateMatrix() called by hand (always composes, as before); being hung on a parent (add, attach). An
   object whose .matrix is written directly must have matrixAutoUpdate off, as three.js itself asks. */
{
  const P = THREE.Object3D.prototype,
    add0 = P.add;
  /* has o moved since its matrix was made? If so its numbers are noted */
  const moved = (o) => {
    const p = o.position,
      q = o.quaternion,
      s = o.scale;
    let c = o._made;
    if (c === undefined) c = o._made = new Float64Array(10).fill(NaN);
    else if (c[0] === p.x && c[1] === p.y && c[2] === p.z && c[3] === q._x && c[4] === q._y && c[5] === q._z && c[6] === q._w && c[7] === s.x && c[8] === s.y && c[9] === s.z) return false;
    c[0] = p.x;
    c[1] = p.y;
    c[2] = p.z;
    c[3] = q._x;
    c[4] = q._y;
    c[5] = q._z;
    c[6] = q._w;
    c[7] = s.x;
    c[8] = s.y;
    c[9] = s.z;
    return true;
  };
  const make = (o) => {
    if (moved(o)) (o.matrix.compose(o.position, o.quaternion, o.scale), (o.matrixWorldNeedsUpdate = true));
  };
  P.updateMatrix = function () {
    moved(this);
    this.matrix.compose(this.position, this.quaternion, this.scale);
    this.matrixWorldNeedsUpdate = true;
  };
  P.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix === P.updateMatrix ? make(this) : this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix);
      else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      this.matrixWorldNeedsUpdate = false;
      force = true;
    }
    const ch = this.children;
    for (let i = 0, n = ch.length; i < n; i++) ch[i].updateMatrixWorld(force);
  };
  P.updateWorldMatrix = function (up, down) {
    const pr = this.parent;
    if (up === true && pr !== null) pr.updateWorldMatrix(true, false);
    if (this.matrixAutoUpdate) this.updateMatrix === P.updateMatrix ? make(this) : this.updateMatrix();
    if (pr === null) this.matrixWorld.copy(this.matrix);
    else this.matrixWorld.multiplyMatrices(pr.matrixWorld, this.matrix);
    if (down === true) for (let i = 0, ch = this.children, n = ch.length; i < n; i++) ch[i].updateWorldMatrix(false, true);
  };
  /* hung on a parent: its place in the world is made afresh, though it has not moved in its own frame */
  P.add = function (...a) {
    for (const o of a) if (o && o.isObject3D) o.matrixWorldNeedsUpdate = true;
    return add0.apply(this, a);
  };
}
