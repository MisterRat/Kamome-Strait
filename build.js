#!/usr/bin/env node
/* Kamome Strait build: joins the source pieces listed in each game's manifest (src/<game>.manifest, one path under src/ per
   line, in order) and writes the finished single-file game to build/. No dependencies: plain Node.

     node build.js            build every game
     node build.js p51        build one game
     node build.js --check    build, then compare each game byte for byte with its baseline (exit code 1 on any difference)
     node build.js --dev      also build the games in development (their menu-card.json "status": "dev") into dev/, which git
                              leaves out: the production pages in build/ never carry them until the user releases the game (the
                              user's, 2026-11-24: "in production" means released on GitHub; in-development games stay out until he
                              gives the OK, which is changing the card's status)

   Never hand-edit a file in build/: the next build overwrites it. Edit the pieces in src/. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const GAMES = {
  p51: {
    out: 'P-51_Mustang_FS.html',
    baseline: 'baseline/P-51_Mustang_FS_5.34.html',
  },
  pce: { out: 'PCE-842.html', baseline: 'baseline/PCE-842_0.51.html' },
  /* the M4A3 Sherman (PLAN_M4A3_Sherman_Tank) and USS Roncador, SS-301 (PLAN_Roncador_SS-301): released as beta (the user's,
     2026-12-13), their menu cards marked Beta (menu-card.json status "beta"); a simulator still in development gets dev: true */
  m4a3: { out: 'M4A3_Sherman.html' },
  ss301: { out: 'SS-301_Roncador.html' },
  /* Kamome Strait: the main menu only, a card linking to each simulator's own page (the user's, 2026-12-13: no game code in it; it
     was every simulator in one page until Kamome 2.13). Its pieces are src/kamome.manifest; '@menu' is the cards (menuCards) */
  kamome: {
    out: 'Kamome_Strait.html',
    launcher: true,
    sims: ['p51', 'pce', 'm4a3', 'ss301'] /* the released ones only, unless --dev (status() below) */,
  },
};

const args = require.main === module ? process.argv.slice(2) : [];
const check = args.includes('--check');
const only = args.filter((a) => !a.startsWith('--'));
const ids = only.length ? only : Object.keys(GAMES);
const dev = args.includes('--dev');
/* a simulator's release status, from its menu card: 'dev' while in development (left out of the production build), 'beta' released
   but marked Beta on its card, else released */
const status = (s) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'src', s, 'menu-card.json'), 'utf8')).status || 'released';
  } catch (e) {
    return 'released';
  }
};
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);

function manifest(id) {
  return fs
    .readFileSync(path.join(ROOT, 'src', id + '.manifest'), 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
}

/* the main menu's cards: each simulator's src/<sim>/menu-card.json (title, kind, line, order), its picture src/<sim>/menu.jpg, and the
   link to its own page from the menu's folder (dir): beside it in build/; from dev/, a released one is in ../build/ */
function menuCards(id, sims, dir) {
  const cards = sims
    .map((s) => {
      const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', s, 'menu-card.json'), 'utf8')),
        href = (dir === 'dev' && !GAMES[s].dev ? '../build/' : '') + GAMES[s].out;
      return Object.assign(c, { id: s, href, img: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(ROOT, 'src', s, 'menu.jpg')).toString('base64') });
    })
    .sort((a, b) => (a.order || 99) - (b.order || 99));
  const v = (fs.readFileSync(path.join(ROOT, 'src', id, 'version-major-minor-the-user-decides-when-the-ma.js'), 'utf8').match(/VERSION = '([^']+)'/) || [])[1];
  return (
    "<script>\n/* the main menu's cards (made by build.js from each simulator's menu-card.json and menu.jpg) and the page's version */\nvar KS_MENU = " +
    JSON.stringify(cards) +
    ',\n  KS_VERSION = ' +
    JSON.stringify(v) +
    ';\n</script>\n'
  );
}
/* the main menu's page: its own pieces (src/kamome.manifest), the cards where '@menu' stands */
function launcher(id, sims, dir) {
  return manifest(id).map((p) => (p === '@menu' ? { text: menuCards(id, sims, dir) } : p));
}

module.exports = { GAMES, manifest, launcher };
if (require.main === module) {
  let failed = false;
  /* the jobs: each game's production page in build/ (the released simulators only); with --dev, a game in development gets its own
     page, and the main menu a dev copy with every card (Kamome_Strait_dev.html), both in dev/ (git leaves dev/ out) */
  const jobs = [];
  for (const id of ids) {
    const g = GAMES[id];
    if (!g) {
      console.error(`unknown game "${id}" (known: ${Object.keys(GAMES).join(', ')})`);
      process.exit(2);
    }
    if (g.dev) {
      if (dev || only.includes(id)) jobs.push({ id, g, dir: 'dev', out: g.out, list: manifest(id) });
      continue;
    }
    if (g.launcher) {
      const rel = g.sims.filter((s) => status(s) !== 'dev');
      jobs.push({ id, g, dir: 'build', out: g.out, list: launcher(id, rel, 'build') });
      if (dev && rel.length < g.sims.length) jobs.push({ id, g, dir: 'dev', out: g.out.replace(/\.html$/, '_dev.html'), list: launcher(id, g.sims, 'dev'), noBase: true });
    } else jobs.push({ id, g, dir: 'build', out: g.out, list: manifest(id) });
  }
  for (const { id, g, dir, out: name, list, noBase } of jobs) {
    fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
    const parts = list.map((p) => {
      if (typeof p === 'object') return Buffer.from(p.text);
      const f = path.join(ROOT, 'src', p);
      if (!fs.existsSync(f)) {
        console.error(`${id}: missing piece src/${p}`);
        process.exit(2);
      }
      return fs.readFileSync(f);
    });
    const out = Buffer.concat(parts);
    const dest = path.join(ROOT, dir, name);
    fs.writeFileSync(dest, out);
    let line = `${id}: ${dir}/${name}  ${out.length} bytes  ${list.length} pieces (${list.filter((p) => typeof p === 'string' && p.startsWith('shared/')).length} shared)  sha ${sha(out)}`;
    if (check && g.baseline && !noBase) {
      const base = fs.readFileSync(path.join(ROOT, g.baseline));
      if (Buffer.compare(base, out) === 0) line += '  == baseline';
      else {
        failed = true;
        let i = 0;
        while (i < out.length && i < base.length && out[i] === base[i]) i++;
        line += `  DIFFERS from ${g.baseline} (${base.length} bytes) at byte ${i}`;
      }
    }
    console.log(line);
  }
  process.exit(failed ? 1 : 0);
}
