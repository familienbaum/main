"""Browser-Tests der Stammbaum-App mit simuliertem GitHub (API + Pages).

Aufruf (im Repository-Ordner):  python tests/run.py
Benötigt: pip install playwright && playwright install chromium
Bildschirmfotos landen in tests/out/ (nicht im Repository).
"""
import base64, hashlib, json, os, re, subprocess, sys, threading, time, uuid
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'out'); os.makedirs(OUT, exist_ok=True)
PORT = 8137; BASE = f'http://localhost:{PORT}/'
OWNER, REPO_NAME, TOKEN, PW, PW2 = 'familienbaum', 'main', 'tok-123', 'Tanne Kompass Rübe', 'Laterne Wolke Birne'

# ---------- simuliertes GitHub ----------
REPO = {}            # Pfad -> bytes (Stand des Branches main)
BLOBS, TREES, COMMITS = {}, {}, {}
HEAD = {'sha': None}; STATS = {'commits': 0}

def _init_repo():
    t = 't0'; TREES[t] = {}; c = 'c0'; COMMITS[c] = {'tree': t}; HEAD['sha'] = c
_init_repo()

def gh_handler(route, request):
    url = request.url; m = re.match(r'https://api\.github\.com/repos/([^/]+)/([^/?]+)/?([^?]*)', url)
    auth = request.headers.get('authorization', '')
    def send(status, body=None, raw=None):
        h = {'Access-Control-Allow-Origin': '*'}
        if raw is not None: return route.fulfill(status=status, body=raw, headers=h, content_type='application/octet-stream')
        return route.fulfill(status=status, body=json.dumps(body or {}), headers=h, content_type='application/json')
    if request.method == 'OPTIONS': return send(204)
    if not m or (m.group(1), m.group(2)) != (OWNER, REPO_NAME): return send(404, {'message': 'Not Found'})
    if auth != 'Bearer ' + TOKEN: return send(401, {'message': 'Bad credentials'})
    path = m.group(3); meth = request.method
    body = json.loads(request.post_data) if request.post_data else {}
    if path == '': return send(200, {'default_branch': 'main', 'permissions': {'push': True}})
    if path.startswith('contents/'):
        p = path[len('contents/'):]
        if p not in REPO: return send(404, {'message': 'Not Found'})
        return send(200, raw=REPO[p])
    if path == 'git/ref/heads/main': return send(200, {'object': {'sha': HEAD['sha']}})
    if path.startswith('git/commits/') and meth == 'GET': return send(200, {'tree': {'sha': COMMITS[path.split('/')[-1]]['tree']}})
    if path == 'git/blobs':
        sha = uuid.uuid4().hex; BLOBS[sha] = base64.b64decode(body['content']); return send(201, {'sha': sha})
    if path == 'git/trees':
        t = dict(TREES[body['base_tree']])
        for e in body['tree']:
            if e['sha'] is None: t.pop(e['path'], None)  # Datei löschen
            else: t[e['path']] = BLOBS[e['sha']]
        sha = uuid.uuid4().hex; TREES[sha] = t; return send(201, {'sha': sha})
    if path == 'git/commits' and meth == 'POST':
        sha = uuid.uuid4().hex; COMMITS[sha] = {'tree': body['tree'], 'parent': body['parents'][0], 'msg': body['message']}; return send(201, {'sha': sha})
    if path == 'git/refs/heads/main' and meth == 'PATCH':
        c = COMMITS[body['sha']]
        if c['parent'] != HEAD['sha']: return send(422, {'message': 'not fast forward'})
        HEAD['sha'] = body['sha']; REPO.clear(); REPO.update(TREES[c['tree']]); STATS['commits'] += 1
        return send(200, {'object': {'sha': body['sha']}})
    return send(404, {'message': 'unbekannt ' + path})

def pages_handler(route, request):  # GitHub Pages liefert den Stand des Branches
    p = request.url.split(BASE, 1)[1].split('?')[0]
    if p in REPO: return route.fulfill(status=200, body=REPO[p], content_type='application/octet-stream')
    return route.fulfill(status=404, body='nicht gefunden')

# ---------- Testrahmen ----------
OK = []; FAIL = []
def check(name, cond, info=''):
    (OK if cond else FAIL).append(name); print(('  ok   ' if cond else '  FEHLT ') + name + (f'  [{info}]' if info and not cond else ''))

def neues_geraet(browser, art='laptop', url=None):
    opt = dict(viewport={'width': 1366, 'height': 800}) if art == 'laptop' else \
        dict(viewport={'width': 820, 'height': 1180}, has_touch=True, is_mobile=True,
             user_agent='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
    ctx = browser.new_context(service_workers='block', **opt)
    ctx.route('https://api.github.com/**', gh_handler)
    ctx.route(re.compile(r'^http://localhost:\d+/(data|medien)/.*'), pages_handler)
    pg = ctx.new_page(); pg.fehler = []
    pg.on('pageerror', lambda e: pg.fehler.append(str(e)))
    pg.goto(url or BASE); pg.wait_for_function('typeof D==="object"&&D&&typeof syncDown==="function"'); pg.wait_for_timeout(400)
    return ctx, pg

def dialog(pg, werte, knopf='[data-r="1"]'):
    pg.wait_for_selector('.sheet input', timeout=8000)
    for name, v in werte.items(): pg.fill(f'.sheet input[name="{name}"]', v)
    pg.click(f'.sheet {knopf}')

def warte(pg, js, ms=15000): pg.wait_for_function(js, timeout=ms)

def online(pg):
    pg.evaluate("location.hash='#info'"); pg.wait_for_timeout(300)
    if pg.evaluate("document.body.classList.contains('ansehen')"): pg.click('[data-modus]'); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.click('[data-act="online"]')

def personen(pg): return pg.evaluate('D.personen.length')

def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            print('1. Start ohne Online-Daten')
            ctx0, pg0 = neues_geraet(b, 'ipad')
            check('Beispielfamilie lädt', personen(pg0) == 26)
            check('keine Fehler', not pg0.fehler, pg0.fehler)
            for r in ['baum', 'personen', 'geschichten', 'zeit', 'info']:
                pg0.evaluate(f"location.hash='#{r}'"); pg0.wait_for_timeout(300)
            check('alle Ansichten ohne Fehler', not pg0.fehler, pg0.fehler)
            pg0.evaluate("location.hash='#info'"); pg0.wait_for_timeout(300)
            for act in ['online', 'backup', 'gedcom', 'imp', 'expMod', 'heft', 'forgetPw']:
                check(f'Info: Knopf {act} vorhanden', pg0.locator(f'[data-act="{act}"]').count() > 0)
            txt = pg0.text_content('#main')
            check('Info: Installieren für Android und Laptop erklärt', 'Android' in txt and 'Edge' in txt)
            check('Info: Admin und Familie erklärt', 'wer darf was' in txt and 'Admin' in txt)
            pg0.screenshot(path=f'{OUT}/ipad-info.png')

            print('1b. „Ich bin …“ pro Gerät')
            pr0 = pg0.evaluate('D.meta.proband')
            sib = pg0.evaluate("[...SIBS].find(id=>id!==D.meta.proband)")
            cous = pg0.evaluate("D.personen.find(p=>(REL.get(p.id)||'').startsWith('Cousin'))?.id")
            pg0.select_option('select[data-ich]', cous); pg0.wait_for_timeout(300)
            check('Ich bin: Ausgangsperson nur auf dem Gerät', pg0.evaluate('ausgang()') == cous and pg0.evaluate('D.meta.proband') == pr0 and not pg0.evaluate('D.meta._mod'))
            check('Ich bin: Bezeichnungen aus neuer Sicht', pg0.evaluate(f"REL.get('{cous}')") == 'Geschwister' and 'Cousin' in (pg0.evaluate(f"REL.get('{pr0}')") or ''), pg0.evaluate(f"REL.get('{pr0}')"))
            pg0.reload(); pg0.wait_for_function('typeof D==="object"&&D&&P&&P.size'); pg0.wait_for_timeout(300)
            check('Ich bin: bleibt nach Neuladen', pg0.evaluate('ausgang()') == cous)
            pg0.evaluate(f"ACT.pmenu({{id:'{sib}'}})"); pg0.click('.sheet [data-act="ichBin"]'); pg0.wait_for_timeout(300)
            check('Ich bin: über Personen-Menü', pg0.evaluate('ausgang()') == sib)
            pg0.evaluate("location.hash='#baum'"); pg0.wait_for_timeout(500)
            check('Ich bin: Baum ohne Fehler', not pg0.fehler, pg0.fehler)
            pg0.evaluate("location.hash='#info'"); pg0.wait_for_timeout(300); pg0.select_option('select[data-ich]', ''); pg0.wait_for_timeout(200)
            check('Ich bin: zurücksetzen', pg0.evaluate('ausgang()') == pr0)
            print('1c. Tastenkürzel')
            pg0.evaluate("location.hash='#start'"); pg0.wait_for_timeout(300); pg0.locator('body').click(position={'x': 5, 'y': 300})
            pg0.keyboard.press('3'); pg0.wait_for_timeout(300)
            check('Taste 3 → Personen', pg0.evaluate('location.hash') == '#personen')
            pg0.keyboard.press('/'); pg0.wait_for_timeout(300)
            check('/ → Suchfeld aktiv', pg0.evaluate("document.activeElement&&document.activeElement.id") == 'q')
            pg0.keyboard.press('Escape'); pg0.evaluate("document.activeElement.blur()")
            kind = pg0.evaluate("D.personen.find(p=>p.vater&&P.has(p.vater)&&vis(p.vater)&&vis(p.id)).id")
            vater = pg0.evaluate(f"P.get('{kind}').vater")
            pg0.evaluate(f"location.hash='#person/{kind}'"); pg0.wait_for_timeout(300)
            pg0.keyboard.press('v'); pg0.wait_for_timeout(300)
            check('V → Vater', pg0.evaluate('location.hash') == f'#person/{vater}')
            pg0.keyboard.press('ArrowRight'); pg0.wait_for_timeout(300)
            check('→ nächste Person', pg0.evaluate('location.hash') != f'#person/{vater}' and pg0.evaluate('location.hash').startswith('#person/'))
            pg0.keyboard.press('e'); pg0.wait_for_timeout(300)
            check('E im Ansehen-Modus ohne Wirkung', pg0.locator('.sheet input[name]:visible').count() == 0)
            pg0.keyboard.press('?'); pg0.wait_for_timeout(300)
            check('? → Übersicht', pg0.locator('.sheet kbd').count() > 5)
            pg0.keyboard.press('Escape'); pg0.wait_for_timeout(300)
            pg0.keyboard.press('2'); pg0.wait_for_timeout(500); pg0.keyboard.press('a'); pg0.wait_for_timeout(300)
            check('A im Baum → Ansicht-Menü', pg0.locator('#ts').count() == 1)
            pg0.keyboard.press('Escape'); pg0.wait_for_timeout(200)
            check('Tastenkürzel: keine Fehler', not pg0.fehler, pg0.fehler)
            ctx0.close()

            print('2. Admin richtet ein (Laptop)')
            ctxA, A = neues_geraet(b)
            A.evaluate("(async()=>{const o=await beispielDaten();delete o.meta.demo;await loadDataset(o);D.meta.demo=false;delete D.meta.demo;await saveD();index();route()})()")
            A.wait_for_timeout(300)
            npriv = A.evaluate('D.personen.filter(p=>p.privat).length'); nmed = A.evaluate('usedMedia(D.personen.filter(p=>!p.privat),D.geschichten.filter(g=>!g.privat),D.meta).size')
            online(A)
            dialog(A, {'owner': OWNER, 'repo': REPO_NAME, 'token': 'falsch'}, '[data-o="verbinden"]'); A.wait_for_timeout(500)
            check('falscher Token wird abgelehnt', A.evaluate('!isAdmin()') and 'data/zugang.json' not in REPO)
            A.fill('.sheet input[name="token"]', TOKEN); A.click('.sheet [data-o="verbinden"]')
            dialog(A, {'a': PW, 'b': PW})
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            check('zugang.json, familie.enc, stand.json angelegt', all(k in REPO for k in ['data/zugang.json', 'data/familie.enc', 'data/stand.json']))
            med = [k for k in REPO if k.startswith('medien/')]
            check(f'Medien einzeln hochgeladen ({len(med)}/{nmed})', len(med) == nmed and nmed > 0)
            alles = b''.join(REPO.values())
            check('nichts im Klartext (Namen, Passwort)', b'Lindhorst' not in alles and PW.encode() not in alles and b'Heinrich' not in alles)
            check('ein Commit pro Speichern', STATS['commits'] == 2, STATS)
            check('Token gemerkt', A.evaluate('isAdmin()'))

            print('3. Familie öffnet (iPad, ohne Token)')
            ctxF, F = neues_geraet(b, 'ipad')
            dialog(F, {'pw': 'falsches Passwort'}); F.wait_for_timeout(600)
            check('falsches Passwort wird abgelehnt', F.evaluate('!!document.querySelector(".sheet input[name=pw]")'))
            F.fill('.sheet input[name="pw"]', PW); F.click('.sheet [data-r="1"]')
            warte(F, '!D.meta.demo&&D.meta.stand')
            check(f'Familie sieht alle außer Privatem ({personen(F)})', personen(F) == 26 - npriv)
            check('private Einträge fehlen', F.evaluate('D.personen.every(p=>!p.privat)&&D.geschichten.every(g=>!g.privat)'))
            check(f'alle Medien geladen ({F.evaluate("MEDIA.size")})', F.evaluate('MEDIA.size') == nmed)
            check('Bilder anzeigbar', F.evaluate("[...MEDIA.values()].some(m=>(m.src||'').startsWith('data:image'))"))
            F.evaluate("location.hash='#baum'"); F.wait_for_timeout(600); F.screenshot(path=f'{OUT}/ipad-familie-baum.png')
            check('Familie: keine Fehler', not F.fehler, F.fehler)
            print('3b. Nur ansehen (Familie)')
            check('Familie startet im Ansehen-Modus', F.evaluate("document.body.classList.contains('ansehen')"))
            pid = F.evaluate('D.personen[0].id')
            F.evaluate(f"location.hash='#person/{pid}'"); F.wait_for_timeout(500)
            check('Profil: kein Bearbeiten-Knopf sichtbar', F.locator('[data-act="editPerson"]:visible').count() == 0)
            F.evaluate(f"ACT.pmenu({{id:'{pid}'}})"); F.wait_for_timeout(200)
            check('Menü: nur „Das bin ich“ sichtbar', F.locator('.sheet [data-act="ichBin"]:visible').count() == 1 and F.locator('.sheet [data-act="delPerson"]:visible').count() == 0)
            F.evaluate('closeSheet()'); F.wait_for_timeout(200)
            F.evaluate(f"ACT.editPerson({{id:'{pid}'}})"); F.wait_for_timeout(300)
            check('Bearbeiten-Aktion gesperrt', F.locator('.sheet input[name]:visible').count() == 0)
            F.evaluate("location.hash='#baum'"); F.wait_for_timeout(500)
            check('Baum: keine Lücken-Felder', F.evaluate("document.querySelectorAll('[data-ph]').length") == 0)
            F.evaluate("location.hash='#info'"); F.wait_for_timeout(300)
            check('Info: Daten pflegen und Familie verborgen', F.locator('.nur-bearbeiten:visible').count() == 0)
            F.click('[data-modus]'); F.wait_for_timeout(300)
            check('Bearbeiten einschaltbar', not F.evaluate("document.body.classList.contains('ansehen')") and F.locator('.nur-bearbeiten:visible').count() > 0)
            F.click('[data-modus]'); F.wait_for_timeout(300)
            check('Admin startet im Bearbeiten-Modus', not A.evaluate("document.body.classList.contains('ansehen')"))

            print('4. Admin ändert → Familie automatisch aktuell')
            stand1 = json.loads(REPO['data/stand.json'])['stand']
            A.evaluate("(async()=>{const p=D.personen.find(p=>!p.privat&&p.vorname);p.vorname='Testname';p._mod='geändert';await saveD();index()})()")
            check('Status zeigt ungespeicherte Änderung', 'gleich' in A.text_content('#sync'))
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            check('neuer Stand online', json.loads(REPO['data/stand.json'])['stand'] > stand1)
            check('Änderungsmarker nach dem Speichern weg', A.evaluate('D.personen.every(p=>!p._mod)'))
            check('private Einträge bleiben beim Admin', A.evaluate('D.personen.filter(p=>p.privat).length') == npriv)
            F.evaluate("SY.last=0;Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
            warte(F, "D.personen.some(p=>p.vorname==='Testname')")
            check('Familie hat neuen Namen ohne eigenes Zutun', True)
            check('keine Medien doppelt hochgeladen', len([k for k in REPO if k.startswith('medien/')]) == nmed)

            print('5. Neues Foto')
            A.evaluate("(async()=>{const c=document.createElement('canvas');c.width=c.height=8;const src=c.toDataURL('image/png');const id=nextId('m',MEDIA.keys());await putMedia(id,{src,caption:'Test',name:'t.png'});const p=D.personen.find(p=>!p.privat);p.fotos=[...(p.fotos||[]),id];await saveD()})()")
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            check('nur das neue Foto hochgeladen', len([k for k in REPO if k.startswith('medien/')]) == nmed + 1)
            F.evaluate("SY.last=0;document.dispatchEvent(new Event('visibilitychange'))")
            warte(F, f'MEDIA.size==={nmed + 1}')
            check('Familie bekommt das neue Foto', True)

            print('6. Offline speichern, später nachholen')
            ctxA.set_offline(True)
            A.evaluate("(async()=>{D.personen.find(p=>p.vorname==='Testname').beruf='Offline-Beruf';await saveD()})()")
            A.evaluate('clearTimeout(SY.plan);syncUp()'); A.wait_for_timeout(400)
            check('offline: Hinweis statt Fehler', 'Offline' in A.text_content('#sync'), A.text_content('#sync'))
            ctxA.set_offline(False); A.evaluate("dispatchEvent(new Event('online'))")
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            ctxX, X = neues_geraet(b); dialog(X, {'pw': PW}); warte(X, '!D.meta.demo&&D.meta.stand')
            check('Offline-Änderung kommt online an', X.evaluate("D.personen.some(p=>p.beruf==='Offline-Beruf')")); ctxX.close()

            print('7. Zweites Admin-Gerät (iPad)')
            ctxB, B2 = neues_geraet(b, 'ipad')
            B2.click('.sheet [data-r="0"]')  # Familien-Abfrage beim Start abbrechen
            online(B2)
            dialog(B2, {'owner': OWNER, 'repo': REPO_NAME, 'token': TOKEN}, '[data-o="verbinden"]'); dialog(B2, {'pw': PW})
            warte(B2, '!D.meta.demo&&D.meta.stand')
            check('iPad-Admin lädt Daten', personen(B2) == 26 - npriv)
            B2.evaluate("(async()=>{D.personen.find(p=>p.vorname==='Testname').notiz='vom iPad';await saveD()})()")
            warte(B2, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            A.evaluate("(async()=>{D.orte.push({id:'o99',name:'Laptopdorf',_mod:'neu'});await saveD()})()")
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')", 30000)
            check('Laptop übernimmt iPad-Änderung vor dem Speichern', A.evaluate("D.personen.some(p=>p.notiz==='vom iPad')"))
            check('Laptop behält eigene Änderung', A.evaluate("D.orte.some(o=>o.name==='Laptopdorf')"))
            check('Laptop behält Privates', A.evaluate('D.personen.filter(p=>p.privat).length') == npriv)
            check('Admin-Geräte: keine Fehler', not A.fehler and not B2.fehler, A.fehler + B2.fehler)

            print('8. Passwort ändern')
            online(A); A.click('.sheet [data-o="pw"]')
            dialog(A, {'a': PW2, 'b': PW2}); warte(A, "document.querySelector('#sync').textContent.includes('Passwort geändert')")
            F.evaluate("SY.last=0;document.dispatchEvent(new Event('visibilitychange'))"); F.wait_for_timeout(800)
            check('entsperrtes Gerät behält Zugang', not F.evaluate('!!document.querySelector(".sheet input[name=pw]")'))
            ctxN, N = neues_geraet(b, 'ipad'); dialog(N, {'pw': PW}); N.wait_for_timeout(600)
            check('altes Passwort geht auf neuem Gerät nicht', N.evaluate('!!document.querySelector(".sheet input[name=pw]")'))
            N.fill('.sheet input[name="pw"]', PW2); N.click('.sheet [data-r="1"]'); warte(N, '!D.meta.demo&&D.meta.stand')
            check('neues Passwort geht', personen(N) == 26 - npriv)
            check('Familie: keine Fehler', not F.fehler and not N.fehler, F.fehler + N.fehler)
            print('9. Link für Verwandte')
            F.evaluate('closeSheet()'); A.evaluate('closeSheet()')
            mutter = A.evaluate("P.get(D.meta.proband).mutter"); vater = A.evaluate("P.get(D.meta.proband).vater")
            mv = A.evaluate(f"P.get('{mutter}').vater"); mm = A.evaluate(f"P.get('{mutter}').mutter")
            check('Testdaten: Mutter mit beiden Eltern', bool(mutter and mv and mm))
            A.evaluate(f"(async()=>{{P.get('{vater}').fotos=P.get('{vater}').fotos||[];await saveD()}})()")
            warte(A, "!SY.plan&&!SY.busy", 30000)
            A.evaluate("location.hash='#info'"); A.wait_for_timeout(300)
            A.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); A.click('[data-act="freigaben"]')
            A.click('.sheet [data-fa="neu"]'); A.wait_for_timeout(200)
            A.fill('#ff input[name="name"]', 'Onkel Test'); A.select_option('#ff select[name="anker"]', mutter); A.wait_for_timeout(200)
            A.check(f'#ff [data-aus="{mv}"]'); A.wait_for_timeout(200)
            check('Vorschau zeigt Personenzahl', 'Personen' in A.text_content('#ff .vorschau'))
            A.click('.sheet [data-fx="ok"]'); A.wait_for_selector('.sheet input[name="pw"]')
            lpw = A.input_value('.sheet input[name="pw"]')
            check('Passwort-Vorschlag aus 4 Wörtern', len(lpw.split('-')) == 4)
            A.click('.sheet [data-r="1"]'); A.wait_for_selector('.sheet input[readonly]')
            url = A.input_value('.sheet input[readonly]')
            fid = A.evaluate("D.meta.freigaben[0].id")
            check('Link enthält ?f=', url.endswith('?f=' + fid))
            warte(A, f"!SY.busy&&!SY.plan", 30000); A.wait_for_timeout(300)
            check('Auszug online', f'data/freigaben/{fid}.enc' in REPO)
            check('Hülle in zugang.json', fid in json.loads(REPO['data/zugang.json']).get('freigaben', {}))
            erwartet = A.evaluate(f"freigabeSicht(ohnePrivat(),D.meta.freigaben[0]).sicht.size")
            check('kein Klartext im Auszug', b'Lindhorst' not in REPO[f'data/freigaben/{fid}.enc'])
            ctxU, U = neues_geraet(b, 'ipad', BASE + '?f=' + fid)
            check('Link-Adresse wird aufgeräumt', '?f=' not in U.url)
            dialog(U, {'pw': PW2}); U.wait_for_timeout(600)
            check('Familien-Passwort öffnet den Link nicht', U.evaluate('!!document.querySelector(".sheet input[name=pw]")'))
            U.fill('.sheet input[name="pw"]', lpw); U.click('.sheet [data-r="1"]'); warte(U, '!D.meta.demo&&D.meta.stand')
            check(f'Onkel sieht nur den Ausschnitt ({personen(U)}/{erwartet})', personen(U) == erwartet and personen(U) < 26 - npriv)
            check('Ankerperson ist Ausgangsperson', U.evaluate('ausgang()') == mutter)
            check('Partner (Vater) sichtbar, ohne Fotos', U.evaluate(f"P.has('{vater}')&&!(P.get('{vater}').fotos||[]).length"))
            gv = A.evaluate(f"P.get('{vater}').vater")
            check('Vorfahren des Partners verborgen', not gv or not U.evaluate(f"P.has('{gv}')"))
            check('ausgeblendete Linie fehlt', not U.evaluate(f"P.has('{mv}')") and U.evaluate(f"P.has('{mm}')"))
            check('keine Link-Schlüssel im Auszug', not U.evaluate('D.meta.freigaben'))
            check('Link-Gerät nur ansehen', U.evaluate("document.body.classList.contains('ansehen')&&!bearbeiten()"))
            U.evaluate("location.hash='#info'"); U.wait_for_timeout(300)
            check('kein Bearbeiten-Schalter, Hinweis „Ausschnitt“', U.locator('[data-modus]').count() == 0 and 'Ausschnitt' in U.text_content('#main'))
            check('Link-Gerät: keine Fehler', not U.fehler, U.fehler)
            print('10. Regeln gelten für neue Einträge')
            A.evaluate(f"""(async()=>{{const mk=(vn)=>{{const id=nextId('n',D.personen.map(p=>p.id));const p={{id,vorname:vn,nachname:'Neu',geschlecht:'w',partner:[],anekdoten:[],fotos:[],_mod:'neu'}};D.personen.push(p);return p}};
              P.get('{mm}').mutter=mk('Sichtbar').id;index();P.get('{mv}').mutter=mk('VerborgenLinie').id;index();P.get('{vater}').mutter=mk('VerborgenPartner').id;index();
              const enk=mk('Enkelkind');enk.mutter=D.meta.proband;index();await saveD()}})()""")
            warte(A, "document.querySelector('#sync').textContent.includes('Gespeichert')&&!SY.plan&&!SY.busy", 30000)
            U.evaluate("SY.last=0;document.dispatchEvent(new Event('visibilitychange'))")
            warte(U, "D.personen.some(p=>p.vorname==='Sichtbar')")
            check('neue Vorfahrin einer sichtbaren Person erscheint', True)
            check('neuer Nachkomme erscheint', U.evaluate("D.personen.some(p=>p.vorname==='Enkelkind')"))
            check('neue Vorfahrin der ausgeblendeten Linie fehlt', not U.evaluate("D.personen.some(p=>p.vorname==='VerborgenLinie')"))
            check('neue Vorfahrin des Partners fehlt', not U.evaluate("D.personen.some(p=>p.vorname==='VerborgenPartner')"))
            F.evaluate("SY.last=0;document.dispatchEvent(new Event('visibilitychange'))"); warte(F, "D.personen.some(p=>p.vorname==='VerborgenPartner')")
            check('Familie sieht weiterhin alles', True)
            print('11. Link löschen'); A.evaluate('closeSheet()'); A.wait_for_timeout(300)
            A.evaluate("location.hash='#info'"); A.wait_for_timeout(300)
            A.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); A.click('[data-act="freigaben"]')
            A.click('.sheet [data-fa="edit"]'); A.click('.sheet [data-fx="del"]'); A.click('.sheet [data-r="1"]')
            warte(A, "document.querySelector('#sync').textContent.includes('Link gelöscht')", 30000)
            warte(A, "!SY.plan&&!SY.busy", 30000); A.wait_for_timeout(500)
            check('Auszug und Hülle entfernt', f'data/freigaben/{fid}.enc' not in REPO and fid not in json.loads(REPO['data/zugang.json']).get('freigaben', {}))
            U.evaluate("SY.last=0;document.dispatchEvent(new Event('visibilitychange'))")
            U.wait_for_selector('.sheet', timeout=10000)
            check('Onkel: Hinweis „gilt nicht mehr“, Daten entfernt', 'gilt nicht mehr' in U.text_content('.sheet') and U.evaluate('!!D.meta.demo'))
            check('Admin/Familie: keine Fehler', not A.fehler and not F.fehler, A.fehler + F.fehler)
            b.close()
    finally:
        srv.kill()
    print(f'\n{len(OK)} ok, {len(FAIL)} fehlen' + (': ' + ', '.join(FAIL) if FAIL else ''))
    sys.exit(1 if FAIL else 0)

if __name__ == '__main__':
    main()
