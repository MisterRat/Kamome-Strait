/* ---------- models that appear in play, built while the page loads ----------
   Some models are made the first time they are wanted, and kept: both sides' fighters when a flight is called up, the convoy's trucks as
   each kind first drives out. Made in play, each stopped the picture for a twentieth of a second or more, just as a fight began. Here
   each is made once as the page loads, where it is not noticed. The P-51 is copied from the player's own aircraft's visible parts,
   so made now it is also whole, whichever view the player is in when it is first wanted.
   A new model that first appears in play is added here.
   The same for the shaders: the graphics driver compiles one the first time a thing that needs it is drawn (a wreck, another country's
   ground), and the picture waits. All the scene's, and these models', are compiled now. */
{
  const ahead = [
    () => buildEnemy().g,
    () => P51DISP.make({ gear: false }).g,
    ...['jeep', 'supply', 'tanker', 'apc'].map((t) => () => new THREE.Mesh(VM.makeDriven(t, SP[t].s))),
  ];
  const G = new THREE.Group();
  for (const f of ahead) G.add(f());
  SURF.measured(G);
  scene.add(G);
  /* a weathered material is given its patch as it is first drawn (the geometry kit): it must have it before it is compiled */
  scene.traverse((o) => o.isMesh && o.geometry && o.geometry.attributes.wxa && THREE.Mesh.prototype.onBeforeRender.call(o, R, scene, cam, o.geometry, o.material));
  R.compile(scene, cam);
  scene.remove(G);
}
