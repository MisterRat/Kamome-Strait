#!/usr/bin/env python3
"""Kamome Strait: does the new build play the same as an old one? For a change meant only to make the games faster or tidier.

Both builds are played with the same clock (the page's own time stands still but for the frames this test steps) and the same dice
(Math.random seeded): 20 s in each simulator, under way or driving. Every second the player's place, every mover (COLL.B) and every
target (T) are compared. It also checks every object's matrix in the new build against three.js's own reckoning (the ocean's is
written by hand, so 1 is expected). Nothing is drawn, so it takes about a minute a simulator.

A change that adds or takes away a thing that rolls dice will differ, and is meant to: this is not a test for those.

Usage: python3 tests/kamome_same_play.py [git ref, default HEAD] [p51,pce,m4a3,ss301]
       (the old build is build/ at that commit, the new one build/ as it is on the disk)"""
import sys, os, subprocess, tempfile
from playwright.sync_api import sync_playwright

REF = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
SIMS = {'p51': 'P-51_Mustang_FS.html', 'pce': 'PCE-842.html', 'm4a3': 'M4A3_Sherman.html', 'ss301': 'SS-301_Roncador.html'}
WHICH = sys.argv[2].split(',') if len(sys.argv) > 2 else list(SIMS)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SMALL = 1e-4  # metres, radians, hit points: a model measured in its distant form differs by less
UUID = '4294967295*Math.random()|0'  # three.js names its objects from the dice: given dice of their own, or one more object shifts every throw
INIT = """(()=>{let us=99;window.__ur=()=>{us=(us*1664525+1013904223)>>>0;return us/4294967296};
 for(const P of [WebGL2RenderingContext.prototype,WebGLRenderingContext.prototype])for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(P[k])P[k]=function(){};
 let s=12345;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};window.__seed=()=>{s=777};
 let vt=1000;const cbs=[];window.requestAnimationFrame=f=>{cbs.push(f);return cbs.length};window.cancelAnimationFrame=()=>{};
 performance.now=()=>vt;const D0=1750000000000;Date.now=()=>D0+Math.floor(vt);
 const TM=new Map();let tid=1e6;const fire=()=>{for(const [i,t] of [...TM].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0]))if(t.at<=vt&&TM.has(i)){t.iv?t.at=vt+Math.max(1,t.iv):TM.delete(i);t.f(...t.a)}};
 window.setTimeout=(f,d,...a)=>(TM.set(++tid,{f,a,at:vt+(d||0)}),tid);window.setInterval=(f,d,...a)=>(TM.set(++tid,{f,a,at:vt+(d||0),iv:d||1}),tid);
 window.clearTimeout=window.clearInterval=i=>{TM.delete(i)};
 window.__run=(n)=>{for(let i=0;i<n;i++){vt+=1000/60;fire();for(const f of cbs.splice(0))f(vt)}};
})()"""
SNAP = r"""()=>{const o=[];const n=x=>typeof x==='number'?x:0;o.push(['pos',pos.x,pos.y,pos.z,q.x,q.y,q.z,q.w,vel.x,vel.y,vel.z]);
 COLL.B.forEach((b,i)=>o.push(['coll'+i,n(b.x),n(b.z),n(b.yaw),n(b.off),n(b.slow)]));
 T.forEach((t,i)=>o.push(['T'+i+t.type,t.m.position.x,t.m.position.y,t.m.position.z,t.m.rotation.x,t.m.rotation.z,n(t.hp),t.dead?1:0]));
 let s=0,c=0;scene.traverse(x=>{const e=x.matrixWorld.elements;s+=Math.abs(e[12])*1e-3+Math.abs(e[13])+Math.abs(e[14])*1e-3+e[0]+e[5]*3+e[8]*7;c++});o.push(['scene',c,s]);return o}"""
ORACLE = r"""()=>{scene.updateMatrixWorld();let bad=0,n=0,ex=[];const m=new THREE.Matrix4(),W=new Map();
 scene.traverse(o=>{const l=o.matrixAutoUpdate?new THREE.Matrix4().compose(o.position,o.quaternion,o.scale):o.matrix;const w=new THREE.Matrix4();o.parent?w.multiplyMatrices(W.get(o.parent)||o.parent.matrixWorld,l):w.copy(l);W.set(o,w);n++;
 for(let i=0;i<16;i++)if(!(w.elements[i]===o.matrixWorld.elements[i])){bad++;if(ex.length<4)ex.push([o.type,o.name,o.matrixAutoUpdate,i,w.elements[i],o.matrixWorld.elements[i]]);break}});return [n,bad,ex]}"""
START = {'p51': 'thr=1', 'pce': 'SHIP.tel=4', 'm4a3': '0', 'ss301': "SIMS.cur.missionPick(SUB_MIS.find(m=>m[0]==='free'));subUnmoor();SUBP.bell=4"}


def play(b, path, s):
    pg = b.new_page(viewport={'width': 480, 'height': 270})
    err = []
    pg.on('pageerror', lambda e: err.append(str(e)[:300]))
    pg.add_init_script(INIT)
    pg.goto('file://' + path, timeout=180000)
    pg.wait_for_timeout(2500)  # the physics engine starts in its own (real) time
    pg.evaluate("()=>{__run(5);document.getElementById('go').click();__seed();__run(30)}")
    pg.evaluate('()=>{' + START[s] + '}')
    key = "(t)=>dispatchEvent(new KeyboardEvent(t,{code:'KeyW',key:'w',bubbles:true}))"
    pg.evaluate(key, 'keydown')
    L, bad = [], []
    for k in range(20):
        if k == 8: pg.evaluate(key, 'keyup')
        pg.evaluate('()=>{__run(60)}')
        L.append(pg.evaluate(SNAP))
        if k % 5 == 4: bad.append(pg.evaluate(ORACLE))
    pg.close()
    return L, bad, err


fails = 0
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                          args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    for s in WHICH:
        R = []
        for tag in ('old', 'new'):
            f = 'build/' + SIMS[s]
            t = subprocess.check_output(['git', '-C', ROOT, 'show', REF + ':' + f]) if tag == 'old' else open(os.path.join(ROOT, f), 'rb').read()
            path = os.path.join(tmp, tag + '_' + SIMS[s])
            with open(path, 'wb') as o: o.write(t.replace(UUID.encode(), UUID.replace('Math.random', '(window.__ur||Math.random)').encode()))
            R.append(play(b, path, s))
        (A, _, ea), (B, bad, eb) = R
        first, worst = None, 0.0
        for k, (x, y) in enumerate(zip(A, B)):
            x, y = [[u for u in z if u[0] != 'scene'] for z in (x, y)]
            if len(x) != len(y): first, worst = first or f'{k + 1} s: {len(x)} things, now {len(y)}', float('inf')
            for u, v in zip(x, y):
                if u != v:
                    d = max(abs((i or 0) - (j or 0)) for i, j in zip(u[1:], v[1:])) if u[0] == v[0] else float('inf')
                    worst = max(worst, d)
                    if d > SMALL and not first: first = f'{k + 1} s: {u} now {v}'
        matrices = max(n[1] for n in bad)
        ok = worst <= SMALL and matrices <= 1 and not eb
        fails += not ok
        print(('PASS' if ok else 'FAIL'), s, f'{len(A[-1]) - 1} things over 20 s:', 'the same to the last bit' if not worst else f'greatest difference {worst:.2g}',
              f'| matrices off: {matrices} of {bad[-1][0]} | page errors {eb}', '' if ok else f'| first: {first} | {bad[-1][2]}', flush=True)
    b.close()
sys.exit(1 if fails else 0)
