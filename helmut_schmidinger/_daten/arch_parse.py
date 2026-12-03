"""Alte Website (web.archive.org, Stand 2025/26) → works_arch.json + disko_arch.json"""
import re, json, html, glob
SP = '/private/tmp/claude-503/-Users-manuelfadljevic-Documents--PERSONAL-animation-tryouts/ba65dd06-9978-4938-8957-8ededa1bb1e0/scratchpad/'
A = SP + 'arch/'

def clean(s):
    s = re.sub(r'https?://web\.archive\.org/web/\d+(?:[a-z]{2}_)?/', '', s)
    s = re.sub(r'/web/\d+(?:[a-z]{2}_)?/', '', s)
    return s
def text(s):
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace('\xa0', ' ')
    s = '\n'.join(re.sub(r'[ \t]+', ' ', l).strip() for l in s.split('\n'))
    return re.sub(r'\n{2,}', '\n', s).strip()
def paras(s):
    """<p>-Absätze (mit Links) → Liste von (text, [links])"""
    out = []
    ps = re.findall(r'<p[^>]*>(.*?)</p>', s, flags=re.S) or [s]
    for p in ps:
        links = re.findall(r'href="([^"]+)"', p)
        t = text(p)
        if t: out.append(dict(t=t, links=links))
    return out

GATT = {'Musiktheater': ('musiktheater', ''), 'Orchesterwerke': ('orchesterwerke', ''),
        'Soloinstrumente_mit_Orchester': ('soloinstrumente-mit-orchester', ''),
        'Ensemble_mit_und_ohne_Solisten': ('ensemble', ''), 'Solowerke': ('solowerke', ''),
        'Duo': ('kammermusik', 'duo'), 'Trio': ('kammermusik', 'trio'), 'Quartett': ('kammermusik', 'quartett'),
        'Quintett': ('kammermusik', 'quintett'), 'Sextett': ('kammermusik', 'sextett'), 'Oktett': ('kammermusik', 'oktett'),
        'Vokalwerke': ('vokalwerke', ''), 'Bearbeitungen': ('bearbeitungen', '')}

works = {}
for f, (g, bes) in GATT.items():
    s = clean(open(A + f'g_{f}.html', encoding='utf-8', errors='replace').read())
    blocks = re.split(r'(?=<div class="searchresultshead link" id="\d+")', s)[1:]
    for b in blocks:
        wid = re.match(r'<div class="searchresultshead link" id="(\d+)"', b).group(1)
        head = b.split('<div class="searchresultscontent')[0]
        title = text(re.search(r'<strong>(.*?)</strong>', head, flags=re.S).group(1))
        divs = re.findall(r'<div>((?:(?!<div>).)*?)<div class="aufklapp_pfeil">', head, flags=re.S)
        sub = text(divs[0]) if divs else ''
        sub_lines = [l for l in sub.split('\n') if l]
        year = ''
        if sub_lines:
            m = re.search(r'\s*\(([^()]*\d{4}[^()]*)\)\s*$', sub_lines[-1])
            if m:
                year = m.group(1)
                sub_lines[-1] = sub_lines[-1][:m.start()].strip()
                sub_lines = [l for l in sub_lines if l]
        content = b.split('<div class="searchresultscontent')[1] if '<div class="searchresultscontent' in b else ''
        dauer = ''
        m = re.search(r'<b>Dauer:\s*(?:&nbsp;)?</b>\s*(.*?)\s*(?:&nbsp;|</div>)', content, flags=re.S)
        if m: dauer = text(m.group(1))
        disko = re.findall(r'Diskographie#(\d+)', content.split('furtherInfo_')[0])
        further = content.split('<div class="furtherinformation', 1)[1] if '<div class="furtherinformation' in content else ''
        fields, texts = [], []
        main, _, rest = further.partition('<div class="line1">')
        saetze = [tuple(text(x) for x in m) for m in re.findall(
            r'<div class="column1 [^"]*sentense">(.*?)</div>\s*<div class="column2 [^"]*sentense">(.*?)</div>\s*<div class="column3 [^"]*sentense">(.*?)</div>\s*<div class="column4 [^"]*sentense">(.*?)</div>', main, flags=re.S)]
        ea = []
        for m in re.findall(r'<div class="column1 [^"]*firstevents">(.*?)</div>(.*?)<div class="cf">', main, flags=re.S):
            cols = dict(re.findall(r'<div class="(column\d) [^"]*firstevents">(.*?)</div>', m[1], flags=re.S))
            ea.append(dict(date=text(m[0]), place=text(cols.get('column2', '')), kind=text(cols.get('column3', '')), perf=text(cols.get('column4', ''))))
        for blk in re.findall(r'<div class="result_(?:grey|white)_line">(.*?)</div>', main, flags=re.S):
            if not text(blk) or text(blk).startswith(('Satzbezeichnungen', 'Erstaufführungen')): continue
            m = re.match(r'\s*<b>([^<:]+):\s*</b>(.*)', blk, flags=re.S)
            if m: fields.append((m.group(1).strip(), m.group(2)))
            else: texts += paras(blk)
        d = {}
        for k, v in fields:
            d.setdefault(k, []).append(v)
        def plain(k): return [text(v) for v in d.get(k, [])]
        line1, _, line2 = rest.partition('<div class="line2">')
        vm = re.search(r'<td id="links" class="mark">(.*?)</td>', line1, flags=re.S)
        verlag = text(vm.group(1)).replace('\n', ', ') if vm else ''
        bm = re.search(r'href="(https?://[^"]+)"[^>]*>\s*bestellen', line1)
        bestell = bm.group(1) if bm else ''
        press = []
        for z in re.findall(r'<td class="zitat">(.*?)</td>', line2, flags=re.S):
            ps = [x['t'] for x in paras(z)]
            if not ps: continue
            src = ps[-1] if len(ps) > 1 and len(ps[-1]) < 90 else ''
            body = ps[:-1] if src else ps
            press.append(dict(text='\n'.join(body), src=src))
        w = works.get(wid)
        if w: continue  # gleiches Werk in mehreren Listen
        works[wid] = dict(id=wid, gattung=g, besetzung=bes, title=title, sub=sub_lines, year=year, dauer=dauer,
                          ua=plain('Uraufführung'), ea=ea, widmung=plain('Widmungsträger'),
                          auftrag=plain('Auftraggeber'), bes_text=plain('Besetzung'), saetze=saetze,
                          libretto=plain('Libretto'), texts=texts, verlag=verlag, bestell=bestell, press=press,
                          disko=disko, school=False)

# Schulen
s = open(A + 'g_Werke_schulenundschueler.html', encoding='utf-8', errors='replace').read()
for wid in re.findall(r'class="searchresultshead link" id="(\d+)"', s):
    if wid in works: works[wid]['school'] = True
    else: print('Schule ohne Werk', wid)

# Diskographie
s = clean(open(A + 'g_Diskographie.html', encoding='utf-8', errors='replace').read())
disko = []
for b in re.split(r'(?=<div class="searchresultshead link" id="\d+")', s)[1:]:
    did = re.match(r'<div class="searchresultshead link" id="(\d+)"', b).group(1)
    wid = re.search(r'active=(\d+)', b)
    title = text(re.search(r'<b>(.*?)</b>', b, flags=re.S).group(1))
    sub = text(re.search(r'<div>\s*(.*?)\s*</div>\s*</div>', b, flags=re.S).group(1))
    perf = text(re.search(r'<div class="column1 discographie">.*?-->(.*?)</div>', b, flags=re.S).group(1)).replace('\n', ' · ')
    media = re.findall(r'_img/(cd|dvd)_medium', b)
    label = ' · '.join(text(x) for x in re.findall(r'<div class="result_grey_line">(.*?)</div>', b, flags=re.S))
    disko.append(dict(id=did, work=wid.group(1) if wid else '', title=title, sub=sub, perf=perf, media=media, label=label))

json.dump(list(works.values()), open(SP + 'works_arch.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(disko, open(SP + 'disko_arch.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print(len(works), Counter(w['gattung'] for w in works.values()), 'Schulen', sum(w['school'] for w in works.values()), 'Disko', len(disko))
print('ohne Jahr', [w['title'] for w in works.values() if not w['year']])
print('Disko ohne Werk', [d['title'] for d in disko if d['work'] not in works])
