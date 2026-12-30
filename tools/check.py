#!/usr/bin/env python3
"""Перевірка набору уроків для бібліотеки програми.
  python3 tools/check.py набір.json          перевірити набір
  python3 tools/check.py набір.json --old 10 ще й 10 випадкових уроків, які вже є в програмі
  python3 tools/check.py --all               перевірити всі уроки програми
Потрібні Chrome або Chromium і пакет playwright. Код кожної вправи справді запускається."""
import functools, glob, http.server, json, os, random, re, shutil, subprocess, sys, threading
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = sys.argv[1:]
FILES = [a for i, a in enumerate(A) if not a.startswith('--') and (i == 0 or A[i - 1] != '--old')]
OLD = int(A[A.index('--old') + 1]) if '--old' in A else 0
ALL = '--all' in A
bad, warn = [], []
packs = [json.load(open(f, encoding='utf-8')) for f in FILES]
names = [os.path.splitext(os.path.basename(f))[0] for f in FILES]

SCRIPTS = re.findall(r'<script src="([\w-]+\.js)"', open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read())
SCRIPTS = SCRIPTS[:SCRIPTS.index('store.js')] + ['runner.js', 'bot.js', 'labs.js']
PAGE = '<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"></head><body><div id="h"></div>' + ''.join(f'<script src="{s}"></script>' for s in SCRIPTS) + '</body></html>'

class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] == '/':
            b = PAGE.encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

INFO = '''()=>({ids:Object.keys(Lessons.by),tr:Object.fromEntries(Object.entries(Lessons.TR).map(([k,t])=>[k,t.l.length])),
 mod:Object.fromEntries(Road.L.map(m=>[m.id,m.tp])),te:Object.keys(Tech.E),lab:Object.keys(Labs.L||{}),
 words:Lessons.TR.en.l.flatMap(l=>(l.words||[]).map(w=>w[0].toLowerCase())),titles:Object.values(Lessons.by).map(l=>l.t.toLowerCase())})'''
RUN = '''async ids=>{const bad=[],cnt={};const mk=()=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-forms');f.style.cssText='border:0;display:block;height:120px;width:343px';document.getElementById('h').replaceChildren(f);return f};
for(const id of ids){const l=Lessons.by[id];if(!l){bad.push([id,'','програма відкинула урок: перевір tr, t, x']);continue}
 for(const[i,x]of(l.x||[]).entries()){cnt[x.k]=(cnt[x.k]||0)+1;const n=i+1,B=(m,z)=>bad.push([id,n,m,z??'']);
 try{
 if(x.k==='type'){if(x.s==null||!x.a?.length){B('немає s або a');continue}for(const a of x.a)if(typeof a==='string')for(const z of x.en?Runner.vr(a):[a])if(!Runner.typed(x,z))B('власна відповідь не проходить',a);if(x.en&&!Runner.typed(x,x.s))B('взірець не проходить',x.s)}
 else if(x.k==='pick'){if(!(x.a in x.o))B('a не вказує на варіант')}
 else if(x.k==='sql'){const a=Sql.check(x,x.r),b=Sql.check(x,x.s||'');if(!a.ok)B('розв’язок не проходить',a.err||a.m);if(b.ok)B('заготовка вже проходить')}
 else if(x.k==='bot'){const a=await Bot.check(x,x.r),b=await Bot.check(x,x.s);if(!a.ok)B('розв’язок не проходить',a.t);if(b.ok)B('заготовка вже проходить')}
 else if(x.k==='js'||x.k==='html'){const fr=x.k==='html'||x.html;const r=await Runner.check(x,x.r,fr?mk():null);if(r.error||r.res.length!==x.t.length||!r.res.every(q=>q.ok))B('розв’язок не проходить',r.error||r.res.map((q,j)=>q.ok?'':x.t[j][0]+(q.e?': '+q.e.m:'')).filter(Boolean));const s=await Runner.check(x,x.s,fr?mk():null);if(!s.error&&s.res.length&&s.res.every(q=>q.ok))B('заготовка вже проходить')}
 else B('невідомий вид вправи',x.k)
 }catch(e){B('помилка перевірки',e.message)}}}
return{bad,cnt}}'''

def chrome():
    for n in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'):
        if shutil.which(n): return shutil.which(n)
    g = sorted(glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome')))
    return g[-1] if g else None

def arr(v): return v if isinstance(v, list) else [v] if v else []
def steps(l): return [z for z in arr(l.get('s')) if isinstance(z, dict)]

def text(l):
    o = [l.get('t', ''), l.get('w', ''), l.get('fin', ''), l.get('hm') or ''] + (l['tx'] if isinstance(l.get('tx'), list) else [l.get('tx') or '']) + (l.get('p') or []) + [w[1] for w in l.get('words') or []]
    for z in steps(l): o += [z.get('h', ''), z.get('n') or ''] + arr(z.get('p')) + [w[1] for w in z.get('w') or []]
    for x in l.get('x') or []: o += [x.get('d', '')] + (x.get('o') or []) + [t[0] for t in x.get('t') or []]
    for q in l.get('q') or []: o += q
    return [s for s in o if isinstance(s, str)]

def shape(P, name, I):
    e = lambda *a: bad.append([name, '', *a])
    if not re.fullmatch(r'\d{4}-\d\d-\d\d[a-z]', name): e('назва файлу має бути датою з літерою, напр. 2027-01-03a')
    for k, n in (('t', 50), ('why', 170)):
        if not P.get(k) or len(P[k]) > n: e(f'{k}: потрібен текст до {n} знаків')
    if not re.fullmatch(r'\d{4}-\d\d-\d\d', P.get('at', '')): e('at: дата')
    if len(json.dumps(P, ensure_ascii=False).encode()) > 180000: e('набір завеликий, поділи на два')
    if not 1 <= len(P.get('ls') or []) <= 24: e('ls: від 1 до 24 уроків')
    seen, words = set(), set(I['words'])
    for l in P.get('ls') or []:
        i = l.get('id', '?'); b = lambda n, m, z='': bad.append([i, n, m, z]); w = lambda n, m, z='': warn.append([i, n, m, z])
        if not re.fullmatch(r'[a-z][\w-]{2,40}', i): b('', 'погана назва id')
        if i in seen: b('', 'id двічі в наборі')
        seen.add(i)
        if i in I['ids']: w('', 'такий id уже є: цей урок замінить старий')
        elif l.get('t', '').lower() in I['titles']: w('', 'урок із такою назвою вже є')
        if l.get('tr') not in I['tr'] and l.get('tr') not in (P.get('tracks') or {}): b('', 'немає такого треку', l.get('tr'))
        if l.get('m') is not None and (l['m'] not in I['mod'] or not isinstance(l.get('tp'), int) or not 0 <= l['tp'] < len(I['mod'][l['m']])): b('', 'немає такої теми дороги', [l.get('m'), l.get('tp')])
        if l.get('te') and l['te'] not in I['te']: b('', 'немає такої статті довідника', l['te'])
        if not 3 <= len(l.get('t', '')) <= 60: b('', 't: 3–60 знаків')
        if len(l.get('w', '')) > 170: b('', 'w: до 170 знаків')
        if not (l.get('p') or l.get('words') or l.get('tx') or l.get('act') or l.get('s')): b('', 'немає пояснення')
        if isinstance(l.get('act'), str): b('', 'act це список кроків для lap, а «спробуй удома» пиши в hm')
        if len(l.get('hm') or '') > 400: b('', 'hm: до 400 знаків')
        S, nx = steps(l), len(l.get('x') or [])
        if l.get('s') is not None and not 2 <= len(S) <= 8: b('', 's: від 2 до 8 частин')
        for n, z in enumerate(S, 1):
            if not 3 <= len(z.get('h', '')) <= 60: b('', f'частина {n}: заголовок h 3–60 знаків')
            if not (z.get('p') or z.get('c') or z.get('w') or z.get('b')): b('', f'частина {n} порожня')
            if len(arr(z.get('p'))) > 5: b('', f'частина {n}: не більше 5 абзаців')
            for q in arr(z.get('p')):
                if len(q) > 290: b('', f'частина {n}: абзац задовгий ({len(q)})')
            for q in (z.get('c') or '').split('\n'):
                if len(q) > 44: w('', 'довгий рядок коду', q)
            for q in z.get('w') or []:
                if len(q) not in (2, 3): b('', f'частина {n}: w це [слово, переклад] або [слово, переклад, звук]', q)
            if any(not isinstance(q, int) or not 0 <= q < nx for q in arr(z.get('x'))): b('', f'частина {n}: x це номери вправ від 0', z.get('x'))
        used = [q for z in S for q in arr(z.get('x'))]
        if len(used) != len(set(used)): b('', 'одна вправа стоїть у двох частинах')
        if S and not used: w('', 'у частинах немає жодної вправи')
        if len(l.get('p') or []) > 6: b('', 'p: не більше 6 пунктів')
        for n, s in enumerate(l.get('p') or [], 1):
            if len(s) > 290: b('', f'пункт {n} задовгий ({len(s)})')
        for s in (l.get('c') or '').split('\n'):
            if len(s) > 60: w('', 'довгий рядок коду', s)
        if l.get('tr') not in ('lap', 'read') and not 1 <= len(l.get('x') or []) <= (12 if S else 6): b('', 'x: від 1 до 6 вправ, в уроці по частинах до 12')
        if not l.get('q') and l.get('tr') not in ('lap', 'read', 'kata', 'en'): b('', 'q: потрібна хоч одна картка')
        for q in l.get('q') or []:
            if len(q) != 2 or len(q[0]) > 130 or len(q[1]) > 220: b('', 'картка: питання до 130, відповідь до 220 знаків', q)
        if not l.get('src') or not all(len(s) == 2 and s[1].startswith('https://') for s in l['src']): b('', 'src: джерела [назва, https-адреса]')
        for k in ('u', 'u2'):
            if l.get(k) and not str(l[k][1]).startswith('https://'): b('', f'{k}: лише https')
        if l.get('tx') is not None and not isinstance(l['tx'], (str, list)): b('', 'tx: один рядок тексту')
        for q in l.get('words') or []:
            if len(q) != 2: b('', 'слово: [англійською, українською]', q); continue
            if q[0].lower() in words: w('', 'слово вже було', q[0])
            words.add(q[0].lower())
        pk = [x.get('a') for x in l.get('x') or [] if x.get('k') == 'pick']
        if len(pk) > 2 and len(set(pk)) == 1: w('', 'правильний варіант завжди на тому самому місці')
        for n, x in enumerate(l.get('x') or [], 1):
            if not x.get('d') or len(x['d']) > 330: b(n, 'd: завдання до 330 знаків')
            if x.get('k') == 'pick' and (len(x.get('o') or []) not in (3, 4) or len(set(x['o'])) != len(x['o'])): b(n, 'o: 3–4 різні варіанти')
            if x.get('k') in ('js', 'html') and not 2 <= len(x.get('t') or []) <= 7: w(n, 't: краще 2–7 перевірок')
        T = '\n'.join(text(l))
        for m, q in (('ʼ', 'апостроф має бути ’'), ('—', 'довге тире: розбий речення або постав двокрапку')):
            if m in T: w('', q)
        r = re.findall(r'\w*[ыэъёЫЭЪЁ]\w*', T)
        if r: b('', 'російські літери', r[:5])
        h = re.findall(r'https?://[^\s\'"<)]+', json.dumps(l.get('p') or [], ensure_ascii=False))
        if h: w('', 'посилання в тексті, краще в u або src', h[:2])

def spell(L):
    if not shutil.which('hunspell'): return
    t = re.sub(r'`[^`]*`', ' ', '\n'.join('\n'.join(text(l)) for l in L)); w = sorted(set(re.findall(r"[А-Яа-яІіЇїЄєҐґ’]{3,}", t)))
    r = subprocess.run(['hunspell', '-d', 'uk_UA', '-l'], input='\n'.join(x.replace('’', "'") for x in w), capture_output=True, text=True)
    if r.returncode == 0 and r.stdout.strip(): print('Слова, яких немає в словнику (глянь очима):', ' '.join(sorted(set(r.stdout.split()))))

from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome()); pg = b.new_page(viewport={'width': 375, 'height': 700}); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/'); I = pg.evaluate(INFO)
    for P, n in zip(packs, names): shape(P, n, I)
    if packs: pg.evaluate('p=>Lessons.extend(p)', packs)
    ids = [l.get('id') for P in packs for l in P.get('ls') or []]
    if ALL: ids += I['ids']
    elif OLD: ids += random.sample([i for i in I['ids'] if not i.startswith('read')], min(OLD, len(I['ids'])))
    r = pg.evaluate(RUN, ids); bad += r['bad']
    # справжня програма: кожен новий урок має відкритись, без помилок і без тексту за краєм
    if packs:
        c = b.new_context(viewport={'width': 375, 'height': 700}, service_workers='block'); q = c.new_page(); qe = []; q.on('pageerror', lambda e: None if 'sandboxed' in str(e) else qe.append(str(e)))
        q.route('**/*', lambda z: z.continue_() if '127.0.0.1' in z.request.url else z.abort())
        q.add_init_script('if(top===self&&!localStorage["shlyah-plan"]){localStorage.setItem("shlyah-plan",JSON.stringify({start:"2026-12-22",tasks:[],goals:[],habits:[]}));localStorage.setItem("shlyah-db",JSON.stringify({lib:' + json.dumps(dict(zip(names, packs))) + '}))}')
        q.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); q.wait_for_function('typeof Lessons=="object"&&typeof Study=="object"'); q.wait_for_timeout(400)
        for l in [l for P in packs for l in P.get('ls') or []]:
            qe.clear(); q.evaluate('i=>{location.hash="l/"+i}', l.get('id')); q.wait_for_timeout(180)
            h = q.locator('#les h1'); t = h.first.inner_text() if h.count() else ''
            if qe or t.strip() != l.get('t', '').strip(): bad.append([l.get('id'), '', 'урок не відкривається', qe[:1] or t])
            o = q.evaluate('''()=>{const a=document.getElementById('les'),w=a.getBoundingClientRect().right;return[...a.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>w+1&&!e.closest('.lh,svg,pre,.tw,.keys,.chips,textarea,.bd0,iframe')}).slice(0,2).map(e=>e.tagName+' '+(e.textContent||'').trim().slice(0,60))}''')
            if o: warn.append([l.get('id'), '', 'щось вилазить за край', o])
        c.close()
    b.close()
spell([l for P in packs for l in P.get('ls') or []])
for x in warn: print('УВАГА ', *[json.dumps(q, ensure_ascii=False) if not isinstance(q, str) else q for q in x if q != ''])
for x in bad: print('ПОМИЛКА', *[json.dumps(q, ensure_ascii=False) if not isinstance(q, str) else q for q in x if q != ''])
if er: print('ПОМИЛКА сторінки', er[:3])
print(f'Уроків {len(ids)}, вправи {r["cnt"]}:', 'є помилки' if bad or er else 'ГАРАЗД'); sys.exit(1 if bad or er else 0)
