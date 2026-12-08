/* =====================================================================================================================
   USS RONCADOR (SS-301) - one file, no external requests (three.js r128 is inlined above this script).
   The submarine simulator of Kamome Strait (plan: docs/PLAN_Roncador_SS-301.md). The world is the shared one (docs/START_HERE.md):
   the boat plugs into it through her role (SUBMARINE below) and builds nothing of the world herself. Built in phases R0-R9; this is
   R0, the groundwork: she lies alongside the tender USS Sperry in the lagoon of Submarine Base Lockwood and can be looked at from outside, or from the
   Officer of the Deck's place on her bridge. Her own pieces are in src/ss301/, listed in src/ss301.manifest.

   CONVENTIONS (the same as every simulator's)
     - The world (terrain, sea, bases, the fleet, the enemy, collisions, stations, drills, menus) is src/shared: reuse or extend it there.
     - Her exterior is the shared MODELS us-roncador, carried in the sea by the shared SUBS (the same boat the PCE hunts in exercises).
     - Controls: change a key or button ONLY in the role's bind table; the help box and the Controls tab are generated from it.
     - Hardcore is always the real figure; game mode is half as hard.
   ===================================================================================================================== */
