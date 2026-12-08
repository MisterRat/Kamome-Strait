/* VERSION: major.minor. The user decides when the major number changes; the minor number goes up with every change. The submarine's
   own line starts at 0.01, as the tank's did (PLAN_Roncador_SS-301 13.3), with a Kamome Strait bump on each submarine change */
const VERSION = '0.15';
document.querySelectorAll('.verTag').forEach((e) => (e.textContent = 'Version ' + VERSION));
/* GAME: which game this build is: its name in messages and the prefix of its saved settings (the only place either is written) */
const GAME = { id: 'ss301', name: 'USS Roncador', key: 'ss301' };
