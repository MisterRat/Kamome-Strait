"""The M4A3's missions played through, automatically (Kamome 1.39): node build.js --dev, then
     python3 tools/m4a3_playthrough.py [m1 m7 ...]        (all of TMIS_LIST if none named; CHROME= the browser, OUT= the report)
For each mission: its start (on land, firm ground, her pitch and roll), 40 s of the enemy and the infantry acting while she holds,
12 s on the accelerator at the driver's station (how far she gets), then every enemy killed, the squads put on their objectives and
the mission's own conditions met (the tank where it must be, the M32's tow): it must end won, with no page errors."""
import os, json, sys
from playwright.sync_api import sync_playwright
HTML = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'M4A3_Sherman.html')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
only = sys.argv[1:]
INIT = r"""()=>{
 window.__end=null; const o=tmisEnd; window.tmisEnd=function(w,G){window.__end={won:w,G:G.map(g=>[g[0],!!g[1]])};return o(w,G)};
 window.__step=(sec)=>{const n=Math.round(sec*30);for(let i=0;i<n;i++){for(let k=0;k<4;k++)SIMS.cur.step(1/120);SIMS.cur.live&&SIMS.cur.live();SIMS.cur.pose(1/30);}};
 window.__st=()=>{const h=WORLD.hm(pos.x,pos.z);return {pos:[+pos.x.toFixed(0),+pos.y.toFixed(1),+pos.z.toFixed(0)],hm:+h.toFixed(1),sea:h<SEA.Y+0.5,v:+DRV.v.toFixed(2),pitch:+(DRV.pitch*57.3).toFixed(0),roll:+(DRV.roll*57.3).toFixed(0),out:!!TDMG.out,hits:TDMG.hits,track:!!TDMG.track,goals:(TMIS.goals||[]).map(g=>g[0]+':'+(g[1]?1:0)).join(' | '),done:TMIS.done}};
 window.__sq=()=>INF.sq.map(s=>[s.side,infAlive(s).length,+s.x.toFixed(0),+s.z.toFixed(0),s.st]);
}"""
CHEAT = r"""(id)=>{
 const M=TMIS.M||TMIS;
 for(const t of T.slice()) if(t.side!=='us'&&!t.dead&&t.type!=='ship'&&(t.kind||t.type)) {try{killT(t)}catch(e){window.__cerr=(window.__cerr||'')+e}}
 if(typeof EN5!=='undefined') for(const e of EN5.men) if(e.t) e.t.dead=true;
 for(const s of INF.sq) if(s.side==='us'&&s.goals.length){const g=s.goals[s.goals.length-1]; s.x=g[0]; s.z=g[1]; s.gi=s.goals.length-1;}
 if(id==='m1') tPlace(LAND.P.camp[0],LAND.P.camp[1],0);
 if(id==='m5') M.work=61;
 if(id==='m10') tPlace(M.south[0],M.south[1],TANK.hdg);
 if(id==='m12') tPlace(M.p[0],M.p[1],TANK.hdg);
 if(id==='m9') {const s=M.sq[0]; s.x=LAND.P.hill56[0]; s.z=LAND.P.hill56[1];}
 if(id==='m11') {const s=M.sq[0]; s.x=M.d[0]; s.z=M.d[1];}
}"""
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg = b.new_page(viewport={'width':960,'height':540}); errs=[]
    pg.on('pageerror', lambda e: errs.append((e.stack or str(e))[:500]))
    pg.goto('file://'+HTML, timeout=180000); pg.wait_for_timeout(3000)
    pg.evaluate("()=>document.getElementById('go').click()"); pg.wait_for_timeout(3000)
    pg.evaluate(INIT)
    if os.environ.get('HC'): pg.evaluate('()=>{FM.on=true}')  # HC=1: with Hardcore on (the real fighting figures)
    ids = pg.evaluate("()=>TMIS_LIST.map(m=>m[0])")
    for id in ids:
        if only and id not in only: continue
        r = {}; e0 = len(errs)
        pg.evaluate("(id)=>{window.__end=null;SIMS.cur.missionPick(TMIS_LIST.find(m=>m[0]===id))}", id)
        pg.evaluate("()=>__step(2)"); r['start'] = pg.evaluate("()=>__st()")
        # natural: 40 s holding still, the AI and the enemy acting
        pg.evaluate("()=>__step(40)"); r['hold40'] = pg.evaluate("()=>__st()"); r['sq40'] = pg.evaluate("()=>__sq()")
        # drive: the driver's station, W for 12 s
        if not r['hold40']['out'] and not r['hold40']['done']:
            p0 = r['hold40']['pos']
            pg.evaluate("()=>STATION.take(4)"); pg.keyboard.down('KeyW'); pg.evaluate("()=>__step(12)"); pg.keyboard.up('KeyW')
            s = pg.evaluate("()=>__st()"); r['drive'] = {'moved': round(((s['pos'][0]-p0[0])**2+(s['pos'][2]-p0[2])**2)**0.5,1), 'st': s}
        # cheat through the goals
        if not pg.evaluate("()=>TMIS.done"):
            pg.evaluate("()=>{TDMG.out=false}")
            pg.evaluate(CHEAT, id); pg.evaluate("()=>__step(3)")
            if id in ('m3',): pg.evaluate(CHEAT, id); pg.evaluate("()=>__step(3)")
            if id=='m6': pg.evaluate("()=>__step(24)")
            if id=='m8':  # the M32 comes, hooks up and tows her 60 m (about seven minutes)
                for _ in range(16):
                    pg.evaluate(CHEAT, id); pg.evaluate("()=>__step(30)")
                    if pg.evaluate("()=>TMIS.done"): break
            if id=='m5': pg.evaluate("()=>{tPlace(LAND.P.ditch[0]-60,LAND.P.ditch[1],Math.PI/2)}"); pg.evaluate("()=>__step(3)")
            pg.evaluate("()=>__step(3)")
        r['end'] = pg.evaluate("()=>window.__end"); r['final'] = pg.evaluate("()=>__st()")
        r['cerr'] = pg.evaluate("()=>window.__cerr||null")
        r['errors'] = errs[e0:]
        res[id] = r
        print(id, json.dumps(r), flush=True)
    b.close()
json.dump(res, open(os.environ.get('OUT', 'm4a3_playthrough.json'),'w'), indent=1)
