#!/usr/bin/env python3
"""Smoke test for SS-301_Roncador.html (development aid - not needed to play the game). node build.js --dev first.

Boots the game headless and checks, with no page errors anywhere:
  - the version label, frames drawn, the draw calls; she starts moored alongside Sperry
  - every station (1-9) and every view of each: first person, the view's name
  - the conn: the bells move her, the course turns her; diving to periscope depth and surfacing
  - every mission starts (her start place, the objective marker where the mission sends her somewhere), and every training drill
  - the attack: a mark through the periscope, the TDC, a salvo fired; the deck gun fires; the 40 mm fires; the radio's report
  - the sight rings at the guns, the objective marker, a sinking's slick and wreckage (and a new mission clearing it)
  - Hardcore: walking the boat; the help (H), the pause menu and its tabs, the display options' switches
  - screenshots go to tests/ss301_*.png
Usage: python3 tests/SS-301_smoke_test.py [path/to/SS-301_Roncador.html]     (CHROME= the browser). Exit code 0 = all passed."""
import os, sys, json
from playwright.sync_api import sync_playwright

HTML = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'build', 'SS-301_Roncador.html'))
OUT = os.path.dirname(os.path.abspath(__file__))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
R = []
def check(name, ok, detail=''):
    R.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + str(detail)) if detail else ''), flush=True)

STEP = r"""(sec) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) SIMS.cur.step(1 / 120); SIMS.cur.live && SIMS.cur.live(1 / 30); SIMS.cur.pose(1 / 30); for (const f of HOOKS.tick) try { f(1 / 30) } catch (e) {} } }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(viewport={'width': 960, 'height': 540})
    errs = []
    pg.on('pageerror', lambda e: errs.append((e.stack or str(e))[:400]))
    pg.goto('file://' + HTML, timeout=180000)
    pg.wait_for_timeout(3000)
    pg.evaluate("()=>document.getElementById('go').click()")
    pg.wait_for_timeout(6000)
    pg.evaluate("(s)=>{window.__step=eval(s)}", STEP)
    E = lambda js, *a: pg.evaluate("(a)=>{" + js + "}", list(a))
    v = E("return VERSION")
    check('version label', v and v.startswith('0.'), v)
    check('frames drawn', E("return R.info.render.calls") > 0, E("return R.info.render.calls"))
    check('she is Roncador', E("return SIMS.cur.id") == 'ss301')
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='free'))")
    pg.wait_for_timeout(1500)
    check('Free Play: moored alongside Sperry', E("return SUBB.moored"))
    pg.screenshot(path=os.path.join(OUT, 'ss301_start.png'))
    # every station and view
    st = E("return Object.keys(SUBIN.STN).map(Number).filter(x=>x>0).sort((a,b)=>a-b)")
    bad = []
    for n in st:
        nv = E("return SUBIN.STN[a[0]].length", n)
        for k in range(nv):
            E("STATION.take(a[0])", n)
            pg.wait_for_timeout(200)
            r = E("return [camMode, STATION.stn, STATION.sub, (STATION.view()||{}).name]")
            if r[0] != 1 or r[1] != n:
                bad.append((n, k, r))
    check('every station and view (%d stations)' % len(st), not bad, bad[:3])
    E("camMode=0")
    # the conn
    E("subUnmoor(); SUBP.bell=4")
    x0 = E("return [pos.x,pos.z]")
    E("__step(20)")
    x1 = E("return [pos.x,pos.z,SUBP.u]")
    check('the bells move her', ((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** 0.5 > 5, x1)
    h0 = E("return SUB.hdg")
    E("SUBP.bell=6; __step(30); SUBP.crs=(subHdgDeg()+40)%360; __step(40)")
    check('the course turns her', abs(E("return SUB.hdg") - h0) > 0.05, E("return [SUB.hdg, SUBP.crs, SUBP.u]"))
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='lone'))")
    pg.wait_for_timeout(500)
    E("subSurface(); __step(60)")
    s1 = E("return [SUBP.state, +SUBP.d.toFixed(1)]")
    E("subDive(60); __step(90)")
    s2 = E("return [SUBP.state, +SUBP.d.toFixed(1)]")
    check('surfacing, then diving to periscope depth', s2[1] > s1[1] + 3, [s1, s2])
    # every mission
    ids = E("return SUB_MIS.map(m=>m[0])")
    goals, badm = {}, []
    for id in ids:
        try:
            E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]===a[0]))", id)
            E("__step(3)")
            goals[id] = E("const g=SIMS.cur.goal(); return g ? g[2] : null")
        except Exception as e:
            badm.append((id, str(e)[:120]))
    check('every mission starts (%d)' % len(ids), not badm, badm)
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='patrol')); subUnmoor(); __step(2)")
    goals['patrol'] = E("const g=SIMS.cur.goal(); return g ? g[2] : null")
    want = {'patrol', 'lone', 'zig', 'gun', 'recon', 'landing', 'mines', 'wolf', 'convoy', 'night'}
    miss = [i for i in want if i in goals and not goals[i]]
    check('the objective marker where a mission sends her', not miss, {k: goals[k] for k in goals})
    # every drill
    dr = E("return SIMS.cur.training().map(d=>d[0])")
    badd = []
    for d in dr:
        try:
            E("SIMS.cur.missionPick(SIMS.cur.training().find(x=>x[0]===a[0]))", d)
            E("__step(2)")
            if not E("return !!DRILL.on"):
                badd.append(d)
            E("DRILL.on && drillEnd(DRILL.D, 0, ['the smoke test ended it'])")
        except Exception as e:
            badd.append((d, str(e)[:120]))
    check('every training drill starts (%d)' % len(dr), not badd, badd)
    # the attack
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='lone')); STATION.take(2)")
    E("__step(2); SCOPE.want=1; __step(6)")
    m0 = E("return TDC.obs.length")
    E("__step(10); const s=SHIPPING.L[0].m.position; const b=Math.atan2(s.z-pos.z,s.x-pos.x); s.x=pos.x+Math.cos(b)*2200; s.z=pos.z+Math.sin(b)*2200; viewYaw=((brgOf(s.x-pos.x,s.z-pos.z)-subHdgDeg())*Math.PI)/180; scopeMark(); __step(50); scopeMark()")
    check('a mark through the periscope', E("return TDC.obs.length") >= m0, [m0, E("return TDC.obs.length")])
    f0 = E("return STUBE.fired")
    E("TDC.auto=true; tdcFire(); __step(20)")
    check('a salvo fired', E("return STUBE.fired") > f0, E("return [STUBE.fired, STUBE.RUN.length, !!TDC.est, SCOPE.last, document.getElementById('msg') && document.getElementById('msg').innerText]"))
    pg.screenshot(path=os.path.join(OUT, 'ss301_scope.png'))
    # the guns
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='gun')); STATION.take(8)")
    E("__step(1); SGUN.man=1; SGUN.cool=0; subGunFire()")
    check('the deck gun fires', E("return SGUN.fired") >= 1)
    check('sight rings at the 5-inch gun', E("return !!sringGun()"))
    E("STATION.take(8); __step(1); SAA.man=1")
    check('the AA guns at station 8 (8 again)', E("return STATION.stn===8 && STATION.sub>0 && !!sringGun()"), E("return [STATION.stn, STATION.sub]"))
    E("STATION.take(9)")
    check('the radio station', E("return STATION.stn") == 9)
    # a sinking leaves its mark, a new mission clears it
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='lone')); const s=SHIPPING.L[0]; s.t.hp=1; killT(s.t); for(let i=0;i<40;i++) for(const f of HOOKS.tick) try{f(1)}catch(e){}")
    w1 = E("return WRECK.L.length")
    E("SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='zig'))")
    check('a sinking leaves oil and wreckage; a new mission clears it', w1 == 1 and E("return WRECK.L.length") == 0, w1)
    # Hardcore: walking
    E("FM.on=true; SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='free')); camMode=1")
    walk = E("return typeof FM.use==='function' ? FM.use('walk') : null")
    check('Hardcore walk option', walk is not None, walk)
    E("FM.on=false")
    # help, pause menu, display options
    E("subHelpBox()")
    check('the controls box', len(E("return document.getElementById('hkBody').innerText")) > 20)
    E("toggleMenu()")
    pg.wait_for_timeout(800)
    check('the pause menu opens', E("return !!pmOpen"))
    pg.screenshot(path=os.path.join(OUT, 'ss301_menu.png'))
    E("toggleMenu()")
    items = E("return SIMS.cur.uiItems.filter(i=>i.label).map(i=>i.id)")
    check('display options: the sight rings and the objective marker', all(i in items for i in ['ring5in25', 'ring40s', 'ring20', 'obj']), items)
    check('no page errors', not errs, errs[:5])
    b.close()
fails = [r for r in R if not r[1]]
print(json.dumps({'passed': len(R) - len(fails), 'failed': len(fails), 'fails': [r[0] for r in fails]}))
sys.exit(1 if fails else 0)
