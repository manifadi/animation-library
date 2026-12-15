"""Termine aus der alten Website (web.archive.org, Snapshots 2024–2026) → Nachher-Klickdummy:
aktuelles.html (alle Aufführungen + Vorträge/Workshops), index.html (neueste Termine),
termin-*.html (Detailseite je Vortrag/Workshop), events_arch.json.
Danach build_site.py laufen lassen → Werkseiten bekommen ihre Aufführungen."""
import re, json, html, glob, unicodedata, sys
SP = sys.argv[1] if len(sys.argv) > 1 else '/private/tmp/claude-503/-Users-manuelfadljevic-Documents--PERSONAL-animation-tryouts/ba65dd06-9978-4938-8957-8ededa1bb1e0/scratchpad/'
A = SP + 'arch/'
ROOT = '/Users/manuelfadljevic/Documents/_PERSONAL/animation-tryouts/helmut_schmidinger/'
K = ROOT + 'klickdummy/'
rd = lambda f: open(K + f, encoding='utf-8').read()
def wr(f, s): open(K + f, 'w', encoding='utf-8').write(s)
E = lambda s: html.escape(s, quote=False)
TODAY = '2026-12-03'
SHOW_FROM = '2025-07-01'   # ältere Termine erst nach „Ältere Termine laden“

def text(s):
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'</(p|div)>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace('\xa0', ' ')
    s = '\n'.join(re.sub(r'[ \t]+', ' ', l).strip() for l in s.split('\n'))
    return re.sub(r'\n{2,}', '\n', s).strip()
def quotes(s): return re.sub(r'"([^"]+)"', r'„\1“', s)
def slugify(t):
    t = t.lower().replace('ß', 'ss').replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue')
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', t)).strip('-')

works = json.load(open(ROOT + '_daten/works_built.json', encoding='utf-8'))
byid = {w['id']: w for w in works}
EXTRA = {'243': ('22-kreuzer', '„22 Kreuzer für haidn und mich chokolade“')}

# ---------- Aufführungen ----------
events = {}
for f in sorted(glob.glob(A + 'a_snap_*.html')) + [A + 'a_aktuelles.html']:
    s = open(f, encoding='utf-8', errors='replace').read()
    for b in re.split(r'(?=<div class="searchresultshead link" id="\d+")', s)[1:]:
        eid = re.match(r'<div class="searchresultshead link" id="(\d+)"', b).group(1)
        b = b.split('<!--')[0]
        c1 = re.search(r'column1_current[^>]*>(.*?)</div>', b, flags=re.S)
        if not c1: continue
        c1 = text(c1.group(1)).split('\n')
        date, time = c1[0], (c1[1] if len(c1) > 1 else '')
        if not re.match(r'\d{4}-\d{2}-\d{2}$', date): continue
        place = text(re.search(r'column2_current[^>]*>(.*?)</div>', b, flags=re.S).group(1)).replace(' - ', ' – ')
        c3 = b.split('column3_current', 1)[1]
        wid = re.search(r'active=(\d+)', c3)
        wid = wid.group(1) if wid else ''
        title = text(re.search(r'<b>(.*?)</b>', c3, flags=re.S).group(1))
        sub = re.search(r'id="line2_current_col1">(.*?)</div>', c3, flags=re.S)
        perf = re.search(r'id="line2_current_col2">(.*?)</div>', c3, flags=re.S)
        rest = c3.split('line2_current_col2', 1)[1].split('</div>', 1)[1] if 'line2_current_col2' in c3 else ''
        note = text(rest).replace('\n', ' · ')
        events[eid] = dict(id=eid, date=date, time=time, place=place, work=wid, title=title,
                           sub=text(sub.group(1)) if sub else '', perf=text(perf.group(1)).replace('\n', ' | ') if perf else '',
                           note=note)
perf_events = sorted(events.values(), key=lambda e: (e['date'], e['id']), reverse=True)

# ---------- Vorträge & Workshops ----------
s = open(A + 'a_vortraege.html', encoding='utf-8', errors='replace').read()
s = s.split('VORTR&Auml;GE &amp; WORKSHOPS:', 1)[1]
s = s.split('<div id="footer', 1)[0].split('id="footer', 1)[0]
s = re.sub(r'<em>(.*?)</em>', lambda m: '⁣' + m.group(1).replace('\n', ' ') + '⁤', s, flags=re.S)
lines = [l for l in text(s).split('\n') if l]
DRE = re.compile(r'^(\d{2})\.(\d{2})\.(?:\s*&\s*\d{2}\.\d{2}\.)?(\d{4})\b(.*)$')
lect, cur = [], None
for l in lines:
    m = DRE.match(l)
    if m:
        cur = dict(date=f'{m.group(3)}-{m.group(2)}-{m.group(1)}', date_label=l[:m.end(3)], lines=[])
        lect.append(cur)
        if m.group(4).strip(): cur['lines'].append(m.group(4).strip())
    elif cur is not None:
        cur['lines'].append(l)
PLACES = [('Gustav-Mahler', 'Klagenfurt – Gustav Mahler Privatuniversität'), ('Juilliard', 'New York (USA) – Juilliard School'), ('Burgenland', 'Burgenland'), ('Mutschellen', 'Mutschellen (CH)'), ('PH der Steiermark', 'Graz – PH Steiermark'),
          ('Frankfurt', 'Frankfurt am Main (D)'), ('Lübeck', 'Lübeck (D)'), ('Plawenn', 'Plawenn (I)'),
          ('Theater an der Wien', 'Wien – Theater an der Wien'), ('Musikschule Wien', 'Wien – Musikschule Wien'),
          ('Universität für Musik und darstellende Kunst Wien', 'Wien – mdw'), ('Innsbruck', 'Innsbruck'),
          ('Wels', 'Wels – Landesmusikschule'), ('Landesmusikschulwerk', 'Oberösterreich'), ('KUG', 'Graz – Kunstuniversität'),
          ('Kunstuniversität Graz', 'Graz – Kunstuniversität'), ('Graz', 'Graz'), ('Linz', 'Linz – Anton Bruckner Privatuniversität'),
          ('Klagenfurt', 'Klagenfurt – Gustav Mahler Privatuniversität'), ('Mozarteum', 'Salzburg – Mozarteum'), ('Salzburg', 'Salzburg'),
          ('Wien', 'Wien'), ('Steiermark', 'Steiermark'), ('Kärnten', 'Kärnten'), ('Tirol', 'Tirol'), ('Vorarlberg', 'Vorarlberg')]
lectures, used = [], set()
for x in lect:
    ls = x['lines']
    if not ls: continue
    tl = [l for l in ls if l.startswith('⁣')]
    if tl:
        title = tl[0]
        desc = [l for l in ls if l is not title]
    else:
        title, desc = ls[0], ls[1:]
    title = quotes(title.strip('⁣⁤ ').strip())
    desc = [quotes(d.replace('⁣', '').replace('⁤', '').strip()) for d in desc if d.strip('⁣⁤ ')]
    blob = ' '.join(desc) + ' ' + title
    place = next((v for k, v in PLACES if k in blob), '')
    low = blob.lower()
    first = (desc[0] if desc else title).lower()
    if first.lstrip('- ,').startswith(('workshop', 'fortbildung', 'meisterklasse', 'kompositionsworkshop', 'einführungsworkshop', 'ganztägiger workshop')): art = 'workshop'
    elif re.search(r'vortrag|keynote|lecture|vorlesung|präsentation|podium|symposi', low): art = 'vortrag'
    else: art = 'workshop'
    desc = [re.sub(r'^, ', 'Weitere Termine: ', re.sub(r'^- ', '', d)) for d in desc]
    slug = slugify(re.sub(r'[„“"]', '', title)); slug = slug if len(slug) <= 55 else slug[:56].rsplit('-', 1)[0]
    if slug in used: slug = f'{slug}-{x["date"][:4]}'
    while slug in used: slug += '-2'
    used.add(slug)
    lectures.append(dict(date=x['date'], date_label=x['date_label'], title=title, desc=desc, place=place, art=art, slug=slug))

json.dump(dict(auffuehrungen=perf_events, vortraege=lectures), open(ROOT + '_daten/events_arch.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ---------- Markup ----------
ARROW = '<svg viewBox="0 0 28 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 7h26M20 1l6 6-6 6"/></svg>'
MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
import datetime
def de_date(iso):
    d = datetime.date.fromisoformat(iso)
    return f'{WD[d.weekday()]}, {d.day:02d}.{d.month:02d}.{d.year}'

def badge(note):
    out = ''
    for part in [p.strip() for p in note.split(' · ') if p.strip()]:
        if re.fullmatch(r'(?:[A-ZÄÖÜ][a-zäöü]+ )?(?:Ur|Erst)aufführung', part):
            cls = 'c-badge c-badge--olive' if part == 'Uraufführung' else 'c-badge'
            out += f'\n    <span class="{cls}" data-acf="hinweis">{E(part)}</span>'
        elif len(part) < 170 and not part.startswith(('Die ', '[')):
            out += f'\n    <p class="c-event__note" data-acf="anmerkung">{E(quotes(part))}</p>'
    return out

def perf_article(e, older=False):
    w = byid.get(e['work'])
    slug, href, title = '', '', quotes(e['title'])
    if w: slug, href = w['slug'], w['href']
    elif e['work'] in EXTRA: slug, title = EXTRA[e['work']]; href = f'werk-{slug}.html'
    perf = ' | '.join(p.strip() for p in e['perf'].split('|') if p.strip())
    sub = f'\n    <span class="c-event__sub">{E(quotes(e["sub"]))}</span>' if e['sub'] else ''
    t = (f'<a class="c-event__title c-event__link" href="{href}" data-acf="werk">{E(title)}</a>' if href
         else f'<span class="c-event__title" data-acf="werk">{E(title)}</span>')
    time = f' · {E(e["time"])}' if e['time'] else ''
    y, m = e['date'][:4], e['date'][5:7]
    return f'''<article class="c-event" data-year="{y}" data-month="{m}" data-work="{slug}"{' data-older' if older else ''}>
  <p class="c-event__date u-mb-0" data-acf="datum">{e["date"]}</p>
  <p class="c-event__place u-mb-0" data-acf="ort">{E(e["place"])}</p>
  <div class="c-event__work">
    <span class="c-event__type" data-acf="art">Aufführung{time}</span>
    {t}{sub}
    <span class="c-event__venue">{E(e["place"])}</span>
    <p class="c-event__performers" data-acf="interpreten">{E(perf)}</p>{badge(e["note"])}
  </div>
  <span class="c-event__arrow" aria-hidden="true">{ARROW}</span>
</article>
'''

def lect_article(l, older=False):
    y, m = l['date'][:4], l['date'][5:7]
    label = 'Workshop' if l['art'] == 'workshop' else 'Vortrag'
    return f'''<article class="c-event" data-year="{y}" data-month="{m}" data-work="" data-art="{l["art"]}"{' data-older' if older else ''}>
  <p class="c-event__date u-mb-0" data-acf="datum">{l["date"]}</p>
  <p class="c-event__place u-mb-0" data-acf="ort">{E(l["place"])}</p>
  <div class="c-event__work">
    <span class="c-event__type" data-acf="art">{label}</span>
    <a class="c-event__title c-event__link" href="termin-{l["slug"]}.html" data-acf="titel">{E(l["title"])}</a>
    <span class="c-event__venue">{E(l["place"])}</span>
    <p class="c-event__performers" data-acf="beschreibung">{E(l["desc"][0] if l["desc"] else "")}</p>
  </div>
  <span class="c-event__arrow" aria-hidden="true">{ARROW}</span>
</article>
'''

allev = [('p', e['date'], e) for e in perf_events] + [('l', l['date'], l) for l in lectures]
allev.sort(key=lambda x: x[1], reverse=True)

# aktuelles.html
out, month = '', None
for kind, d, x in allev:
    older = d < SHOW_FROM
    if d[:7] != month:
        month = d[:7]
        out += f'<h2 class="c-events__month"{" data-older" if older else ""}>{MONTHS[int(d[5:7]) - 1]} {d[:4]}</h2>\n'
    out += perf_article(x, older) if kind == 'p' else lect_article(x, older)
akt = rd('aktuelles.html')
akt = re.sub(r'(<div class="c-events" data-event-list>\n).*?(</div>\n\n\n<div class="c-loadmore">)', lambda m: m.group(1) + out + m.group(2), akt, flags=re.S)
akt = akt.replace('<div class="c-loadmore"><button class="c-btn c-btn--outline" type="button">Ältere Termine laden</button></div>',
                  '<div class="c-loadmore"><button class="c-btn c-btn--outline" type="button" data-load-older>Ältere Termine laden</button></div>')
akt = re.sub(r'<!-- Quelle:.*?-->\n', '', akt)
akt = akt.replace('<div class="c-events" data-event-list>', '<!-- Quelle: alte Website (web.archive.org, Snapshots 02/2024 – 08/2026) · _daten/build_termine.py -->\n<div class="c-events" data-event-list>', 1)
wr('aktuelles.html', akt)

# index.html: die 4 neuesten Termine (Datum >= heute gibt es im Archiv noch nicht → neueste zuerst)
idx = rd('index.html')
home = ''.join(perf_article(x) if k == 'p' else lect_article(x) for k, d, x in allev[:4])
idx = re.sub(r'(<div class="c-events c-events--compact" data-event-list>\n).*?(</div>\n  </div>\n</section>)', lambda m: m.group(1) + home + m.group(2), idx, count=1, flags=re.S)
idx = idx.replace('<h2>Nächste Termine</h2>', '<h2>Termine</h2>')
wr('index.html', idx)

# termin-*.html
import os
tpl = rd(os.path.basename(sorted(glob.glob(K + 'termin-*.html'))[0]))
for f in glob.glob(K + 'termin-*.html'): os.remove(f)
head, rest = tpl.split('<!-- Termin-Detailseite', 1)
tail = rest.split('</div>\n  </main>', 1)[1]
for i, l in enumerate(lectures):
    label = 'Workshop' if l['art'] == 'workshop' else 'Vortrag'
    ttl = re.sub(r'[„“]', '', l['title'])
    h = head.replace(re.search(r'<title>.*?</title>', head).group(0), f'<title>{E(ttl[:70])} – {label} | Helmut Schmidinger</title>')
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{label} am {de_date(l["date"])}{", " + E(l["place"]) if l["place"] else ""}">', h)
    when = l['date_label'] if '&' in l['date_label'] else de_date(l['date'])
    facts = f'<dt>Datum</dt><dd>{E(when)}</dd>' + (f'<dt>Ort</dt><dd>{E(l["place"])}</dd>' if l['place'] else '') + f'<dt>Format</dt><dd>{label}</dd>'
    paras = ''.join(f'<p>{E(d)}</p>' for d in l['desc']) or '<p>[Beschreibung folgt]</p>'
    near = [x for x in lectures if x is not l]
    near.sort(key=lambda x: abs(datetime.date.fromisoformat(x['date']).toordinal() - datetime.date.fromisoformat(l['date']).toordinal()))
    more = ''.join(lect_article(x).replace(' data-work="" data-art="' + x['art'] + '"', '').replace(f' data-year="{x["date"][:4]}" data-month="{x["date"][5:7]}"', '') for x in sorted(near[:3], key=lambda x: x['date'], reverse=True))
    body = f'''<!-- Termin-Detailseite (WP: single-termin.php) – für Termine der Art „Workshop“ und „Vortrag“.
     Aufführungen verlinken weiterhin auf die Werkseite. Leere ACF-Felder werden automatisch ausgeblendet.
     Inhalt: alte Website, Lehre › Vorträge & Workshops (web.archive.org) -->
<ol class="c-breadcrumb"><li><a href="aktuelles.html">Termine</a></li><li>{label}</li></ol>
<header class="c-page-head">
  <h1 class="c-page-head__title" data-acf="post_title">{E(l["title"])}</h1>
  <p class="p-work-head__sub" data-acf="datum">{E(when)}{" · " + E(l["place"]) if l["place"] else ""}</p>
  <div class="p-work-head__badges"><span class="c-badge c-badge--olive" data-acf="art">{label}</span></div>
</header>

<!-- ACF-Feldgruppe "Termin" -->
<dl class="c-facts">{facts}</dl>
<section class="c-block">
  <div class="c-block__head c-block__head--label"><h2>Abstract</h2></div>
  <div class="c-prose" data-acf="the_content">
    {paras}
  </div>
</section>
<section class="c-block">
  <div class="c-block__head"><h2>Weitere Vorträge &amp; Workshops</h2><a class="c-link-arrow" href="aktuelles.html">Alle Termine {ARROW}</a></div>
  <div class="c-events c-events--compact">
{more}  </div>
</section>
<nav class="c-pager" aria-label="Termine">
  <a class="c-pager__link" href="aktuelles.html"><span class="c-link-arrow c-link-arrow--back">{ARROW} Zurück zu allen Terminen</span></a>
</nav>
    </div>
  </main>'''
    wr(f'termin-{l["slug"]}.html', h + body + tail)

from collections import Counter
print('Aufführungen', len(perf_events), perf_events[-1]['date'], '–', perf_events[0]['date'])
print('ohne Werkseite', sorted({e['title'] for e in perf_events if e['work'] not in byid and e['work'] not in EXTRA}))
print('Vorträge/Workshops', len(lectures), Counter(l['art'] for l in lectures), 'ohne Ort', [l['title'][:40] for l in lectures if not l['place']])
print('Hinweise', Counter(e['note'] for e in perf_events))
