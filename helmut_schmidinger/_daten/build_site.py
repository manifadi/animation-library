"""Nachher-Klickdummy aus der alten Website (web.archive.org, Stand 2025/26) befüllen:
alle Werkseiten, Gattungslisten, Zähler, Instrumente, Kontexte, Diskographie."""
import re, json, html, glob, os, unicodedata
SP = os.path.dirname(os.path.abspath(__file__)) + '/'   # Rohdaten liegen in _daten/ (works_arch.json = Stand 12/2026)
K = '/Users/manuelfadljevic/Documents/_PERSONAL/animation-tryouts/helmut_schmidinger/klickdummy/'
rd = lambda f: open(K + f, encoding='utf-8').read()
def wr(f, s): open(K + f, 'w', encoding='utf-8').write(s)
E = lambda s: html.escape(s, quote=True)

works = json.load(open(SP + 'works_arch.json', encoding='utf-8'))
disko = json.load(open(SP + 'disko_arch.json', encoding='utf-8'))
byid = {w['id']: w for w in works}

def key(s):
    s = s.lower().replace('ß', 'ss')
    s = unicodedata.normalize('NFKD', s)
    return re.sub(r'[^a-z0-9]', '', s)
def quotes(s):
    return re.sub(r'"([^"]+)"', r'„\1“', s)
def nice_title(t):
    t = t.strip()
    lead = t[:1] in '"„“'
    t = t.strip('"„“” ').replace(' - ', ' – ')
    return f'„{t}“' if lead else t
def strip_q(s): return re.sub(r'^[„“"…. ]+', '', s)

# ---------- Normalisieren ----------
for w in works:
    w['t'] = nice_title(w['title'])
    w['subs'] = [quotes(x) for x in w['sub']]
    w['y'] = max(int(x) if len(x) == 4 else 0 for x in re.findall(r'\d{2,4}', w['year']))
    w['dur'] = w['dauer'].replace("'", '’') if w['dauer'] else ''
    w['eigen'] = not w['verlag']
    w['verlag_name'] = w['verlag'] or 'Edition Litmus (Eigenverlag Helmut Schmidinger)'

# Pressequelle steht teils in derselben Zeile wie das Zitat
for w in works:
    for q in w['press']:
        lines = q['text'].strip().split('\n')
        if not q['src'] and len(lines) > 1 and len(lines[-1]) < 70:
            q['src'], q['text'] = lines[-1], '\n'.join(lines[:-1])
        q['src'] = q['src'].strip(' –-')
def split_press(q):
    """Feedback Helmut 12/2026: je Pressebericht ein eigenes Feld. Kurze Zeile ohne Satzzeichen am Ende = Quelle."""
    out, buf = [], []
    for l in q['text'].strip().split('\n'):
        l = l.strip()
        if not l: continue
        if buf and len(l) < 70 and not l.endswith(('.', '!', '?', '“', '"', '…', ':')):
            out.append({'text': '\n'.join(buf), 'src': l}); buf = []
        else: buf.append(l)
    if buf: out.append({'text': '\n'.join(buf), 'src': q['src']})
    elif out and q['src']: out.append({'text': '', 'src': q['src']})
    return [o for o in out if o['text']] or [q]
for w in works:
    w['press'] = [p for q in w['press'] for p in split_press(q)]

# Slugs: bestehende Seiten behalten ihre Dateinamen (Links aus Terminen, Startseite)
KEEP = {'akrostichon': 'akrostichon', 'alsfridolinflotefloten': 'als-fridolin-floete-floeten-ging', 'anagrammophon': 'anagrammophon',
        '477a': 'begegnungszonen', 'dreikratere': 'drei-kratere', 'jetsettrio': 'jet-set-trio', 'sergeprokofieffpeter': 'peter-und-der-wolf',
        'viergefiederteworte': 'vier-gefiederte-worte', 'woderbartl': 'wo-der-bartl-den-most-holt', 'zyklen': 'zyklen',
        'wasmachtman': 'was-macht-man-mit-einer-idee'}
def slugify(t):
    s = t.lower()
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')): s = s.replace(a, b)
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s[:48].rstrip('-') or 'werk'
used = set()
for w in sorted(works, key=lambda w: w['id'] != w['id']):
    k = key(w['title'])
    slug = next((v for p, v in KEEP.items() if k.startswith(p)), None)
    if not slug:
        slug = slugify(strip_q(w['t']))
        if slug in used or slug in ('konzert', 'duo', 'restzeit', 'a-piacere', 'nur-ein-hauch-und-er-ist-zeit'):
            extra = slugify(w['subs'][0] if w['subs'] else w['gattung'])[:24]
            slug = f'{slug}-{extra}'.rstrip('-')
        while slug in used: slug += '-2'
    used.add(slug)
    w['slug'] = slug
    w['href'] = f'werk-{slug}.html'

GNAME = {'musiktheater': 'Musiktheater', 'orchesterwerke': 'Orchesterwerke', 'soloinstrumente-mit-orchester': 'Soloinstrumente mit Orchester',
         'ensemble': 'Ensemble mit und ohne Solisten', 'solowerke': 'Solowerke', 'kammermusik': 'Kammermusik', 'vokalwerke': 'Vokalwerke', 'bearbeitungen': 'Bearbeitungen'}

# ---------- Instrumente ----------
INSTR = [
    ('violine', 'Violine', r'Violine|\bVl\.|Streichquartett|Streichtrio|Klaviertrio|Streichquintett|Klavierquintett|Klavierquartett'),
    ('viola', 'Viola', r'Viola|\bVa\.|Streichquartett|Streichtrio|Streichquintett|Klavierquintett|Klavierquartett'),
    ('violoncello', 'Violoncello', r'Violoncell|\bVc\.|Cello|Streichquartett|Streichtrio|Klaviertrio|Streichquintett|Klavierquintett|Klavierquartett'),
    ('kontrabass', 'Kontrabass', r'Kontrabass(?!flöte)|\bKb\.'),
    ('blockfloete', 'Blockflöte', r'[Bb]lockflöte|Blfl\.|Altblockflöte'),
    ('floete', 'Flöte', r'(?<![Bb]lock)(?<![Aa]ltblock)(?:Quer|Alt|Bass)?[Ff]löte|\b(?:A|B|Kb)?[Ff]l\.'),
    ('oboe', 'Oboe', r'Oboe|\bOb\.|Bläserquintett|Bläseroktett'),
    ('klarinette', 'Klarinette', r'Klarinette|\bKl\.|\bKlar\.|Bläserquintett|Bläseroktett'),
    ('fagott', 'Fagott', r'Fagott|\bFg\.|Bläserquintett|Bläseroktett'),
    ('horn', 'Horn', r'\bHorn|\bHr\.|Bläserquintett|Bläseroktett'),
    ('trompete', 'Trompete', r'Trompete|\bTrp\.'),
    ('posaune', 'Posaune', r'Posaune|\bPos\.'),
    ('schlagwerk', 'Schlagwerk', r'Schlagwerk|Schlagzeug|[Pp]erkussion|\bPerk\.|Trommel|Pauke|\bPk\.|Marimba|Vibraphon'),
    ('klavier', 'Klavier', r'Klavier|\bKlav\.|\bPf\.'),
    ('cembalo', 'Cembalo', r'Cembalo'),
    ('orgel', 'Orgel', r'Orgel'),
    ('harfe', 'Harfe', r'Harfe'),
    ('zither', 'Zither', r'Zither'),
    ('akkordeon', 'Akkordeon', r'Akkordeon'),
    ('gesang', 'Gesang', r'Sopran|Mezzo|\bAlt\b|Tenor|Bariton|\bBass\b|Singstimme|Frauenstimmen|Sängerin'),
    ('chor', 'Chor', r'[Cc]hor\b|Chor '),
    ('sprecher', 'Sprecher:in', r'Sprecher|Erzähler'),
]
for w in works:
    g = w['gattung']
    if g in ('orchesterwerke', 'musiktheater', 'bearbeitungen'):
        w['instr'] = []; continue
    if g in ('soloinstrumente-mit-orchester', 'ensemble'):
        t = w['title'] + ' ' + ' '.join(w['sub'])
        t = re.sub(r'(\d+ )?Streicher|(Streich|Blas|Kammer|kleine[sm]? |große[sm]? )?[Oo]rchester|Kammerensemble|Ensemble|chorische Blechbläser', '', t)
    else:
        t = w['title'] + ' ' + ' '.join(w['sub']) + ' ' + ' '.join(w['bes_text'])
    w['instr'] = [k for k, _, rx in INSTR if re.search(rx, t) and not (k in ('gesang', 'chor') and g != 'vokalwerke')]
    if key(w['title']).startswith(('attackunddecay', 'vonderellbogen')): w['instr'] = ['klavier']
    if key(w['title']).startswith('alsfridolin'): w['instr'] = ['blockfloete', 'sprecher']
    if key(w['title']).startswith('flotteflips'): w['instr'] = ['floete']

# ---------- Kontexte ----------
REL = [
    ('komponisten', 'Johann Sebastian Bach', 'Suite für Violoncello Solo Nr. 5 BWV 1011', 'Wenn sie schweigen', 'wörtliches Zitat'),
    ('komponisten', 'Johann Sebastian Bach', 'Kantate „Wachet auf, ruft uns die Stimme“ BWV 140', 'Postdormitium', 'wörtliches Zitat'),
    ('komponisten', 'Johann Sebastian Bach', 'Chromatische Fantasie und Fuge BWV 903', 'Chromatische Fantasie ohne Fuge', 'Zitat des Fugenthemas'),
    ('komponisten', 'Johann Sebastian Bach', 'Choral „Herr, nicht schicke deine Rache“ BWV 463', 'Post Scriptum', 'motivisches Material'),
    ('komponisten', 'Johann Sebastian Bach', 'verschiedene Werke', 'Findlinge', 'Zitate als Satzbeginn'),
    ('komponisten', 'Thekla Badarczewska', 'Gebet einer Jungfrau', 'schickt sich', 'Zitat'),
    ('komponisten', 'Ludwig van Beethoven', 'Albumblatt „Für Elise“ WoO 59', 'Albumblatt für Elisabeth', 'Zitat'),
    ('komponisten', 'Ludwig van Beethoven', 'Trio in B-Dur op. 11', 'Gesang zwischen den Stühlen', 'quasi Zitat'),
    ('komponisten', 'Ludwig van Beethoven', 'Bagatellen op. 119 und op. 126', 'Sechs Bagatellen', 'Titel, Tonbuchstaben'),
    ('komponisten', 'Ludwig van Beethoven', 'Violinkonzert in D-Dur op. 61', 'wenn er immer so einen Riesen', 'motivisches Material'),
    ('komponisten', 'Ludwig van Beethoven', 'Brief „An die unsterbliche Geliebte“', 'Mein Engel, mein alles', 'Vertonung'),
    ('komponisten', 'Ludwig van Beethoven', 'Konversationshefte', 'einzelne Puncte ihrer Flugbahn', 'Titel, Textvorlage'),
    ('komponisten', 'Alban Berg', 'Kammerkonzert für Klavier und Geige mit 13 Bläsern', 'Wenn die Strenge', 'Besetzung, Form, Tonmaterial'),
    ('komponisten', 'Johannes Brahms', 'Trio in a-moll op. 114', 'Gesang zwischen den Stühlen', 'Tonreihe (quasi Zitat)'),
    ('komponisten', 'Johannes Brahms', 'Sinfonie Nr. 1 in c-moll op. 68', 'Ausgangspunkte', 'Tonbuchstaben, Besetzung, Rhythmuszitat'),
    ('komponisten', 'Johannes Brahms', 'Intermezzi op. 76, 117, 118', 'Intermezzo', 'Hommage an die Gattung'),
    ('komponisten', 'Anton Bruckner', 'Psalm 114 WAB 36', 'Ich glaube, darum rede ich', 'Fortschreibung'),
    ('komponisten', 'Rudi Goguel', 'Moorsoldaten', 'Drei Momente', 'motivisches Material'),
    ('komponisten', 'Joseph Haydn', '', 'Metamorphosen über Joseph Haydn', 'Tonbuchstaben, Besetzung'),
    ('komponisten', 'Joseph Haydn', 'Brief an Maria Anna von Genzinger, 9. Februar 1790', 'da siz ich in meiner Einöde', 'Satztitel, Wortrhythmus'),
    ('komponisten', 'Joseph Haydn', 'Klaviertrio Hob. XV:30', 'Es beginnt', 'Zitat'),
    ('komponisten', 'Heinrich Isaac', 'Innsbruck, ich muss dich lassen', 'Weißkunigs letzter Ritt', 'Zitat'),
    ('komponisten', 'Franz Liszt', 'Brief an Marie d’Agoult, 1834', 'Montagmorgen 1834', 'Transkription'),
    ('komponisten', 'Gustav Mahler', 'Briefe an Anna von Mildenburg', 'und mich nach ihm zu Tode', 'Vertonung'),
    ('komponisten', 'Bohuslav Martinů', 'Pastorely ze Stowe H. 335', 'Concerto Grosso 315', 'Besetzung'),
    ('komponisten', 'Johann Mattheson', '„Der vollkommene Kapellmeister“, Kapitel „Klangrede“', 'Ich zweiffle', 'Musikalisierung von Textmaterial'),
    ('komponisten', 'Felix Mendelssohn Bartholdy', 'Ouvertüre zu „Die Hochzeit des Camacho“ op. 10', 'hoc scripserunt', 'quasi Zitat'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Brief an den Vater, 26. November 1777', 'ich gute eine wünsche nacht', 'Titel, „Schüttelform“'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Briefe; Fragment KV Anh. 46 (374g)', 'verse sind wohl', 'Zitat, Material für Rhythmus und Tonhöhen'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'ausgewählte Briefe', 'dass sie schatten', 'Vertonung'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Sonatensatz in g KV 312', 'Attack und Decay', 'motivisches Material'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Fragment KV Anh. 51 (501a)', 'geschüttelt, nicht gerührt', 'Zitat, motivisches Material'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Klavierkonzert KV 415', 'a piacere', 'Zahlenfolge 4-1-5, motivisches Material'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Streichquartette', 'Zyklen', 'Struktur der Streichquartettzyklen'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Kanon KV 561', 'W. A. Mozart: Bona Nox', 'Bearbeitung'),
    ('komponisten', 'Wolfgang Amadeus Mozart', 'Lied KV 596', 'W. A. Mozart: Komm lieber Mai', 'Bearbeitung'),
    ('komponisten', 'Serge Prokofieff', 'Peter und der Wolf op. 67', 'Serge Prokofieff: Peter und der Wolf', 'Bearbeitung'),
    ('komponisten', 'Maurice Ravel', 'Liederzyklus „Don Quichotte à Dulcinée“', 'hoc scripserunt', 'motivisches Material'),
    ('komponisten', 'Erik Satie', 'Musique d’ameublement', 'Der Ohrensessel', 'Hommage'),
    ('komponisten', 'Franz Schubert', 'Sinfonie in h-moll D 759', 'unvollendet', 'Zitat'),
    ('komponisten', 'Franz Schubert', 'Die Forelle D 550', 'Etwas lebhaft', 'motivisches Material, Zitat'),
    ('komponisten', 'Franz Schubert', 'Quartettsatz in c-Moll D 703', 'Nur ein Hauch', '„Fortsetzung“'),
    ('komponisten', 'Franz Schubert', '„Der Wegweiser“ aus D 911', 'An meine Freunde', 'Harmoniefolge in Satz V'),
    ('komponisten', 'Franz Schubert', 'Erlkönig D 328', 'Erlkönig', 'Textvorlage'),
    ('komponisten', 'Richard Strauss', 'Don Quixote op. 35', 'Jahrzehnte spiele ich', 'Zitat'),
    ('komponisten', 'Richard Strauss', 'Don Quixote op. 35', 'hoc scripserunt', 'Zitat'),
    ('komponisten', 'Georg Philipp Telemann', 'Suite „Burlesque de Quichotte“ TWV 55:G10', 'hoc scripserunt', 'motivisches Material'),
    ('komponisten', 'Richard Wagner', 'Walkürenritt aus „Die Walküre“', 'Four and more', 'Zitat'),
    ('komponisten', 'Kurt Weill', 'Violinkonzert', '#13', 'Besetzung'),
    ('komponisten', 'Gregorianik', 'Veni creator · Dies irae', 'Vier gefiederte Worte', 'Zitat'),
    ('persoenlichkeiten', 'Thomas Bernhard', '„Die Macht der Gewohnheit“', 'Jahrzehnte spiele ich', 'Titel'),
    ('persoenlichkeiten', 'Johann Wolfgang von Goethe', 'Wandrers Nachtlied', 'Über allen Gipfeln', 'Titel, Tonbuchstaben'),
    ('persoenlichkeiten', 'Johann Wolfgang von Goethe', 'Das Veilchen', 'Das Veilchen', 'Wortrhythmus'),
    ('persoenlichkeiten', 'Johann Wolfgang von Goethe', 'Das Veilchen · Das Heidenröslein', 'sub rosa', 'Textstruktur'),
    ('persoenlichkeiten', 'Johann Wolfgang von Goethe', 'Faust', 'Verweile doch', 'Titel'),
    ('persoenlichkeiten', 'Johann Wolfgang von Goethe', 'Erlkönig', 'Erlkönig', 'Textvorlage'),
    ('persoenlichkeiten', 'Erich Kästner', 'Gesang zwischen den Stühlen', 'Gesang zwischen den Stühlen', 'Titel'),
    ('persoenlichkeiten', 'Erich Kästner', 'Das letzte Kapitel', 'Das letzte Kapitel', 'Textvorlage'),
    ('persoenlichkeiten', 'Kaiser Maximilian I.', 'Der Weißkunig', 'Weißkunigs letzter Ritt', 'Titel'),
    ('persoenlichkeiten', 'Rainer Maria Rilke', 'ausgewählte Gedichte', 'was uns anrührt', 'Struktur einer Zweierbeziehung'),
    ('persoenlichkeiten', 'Rainer Maria Rilke', '„Der Sänger singt vor einem Fürstenkind“', 'Vergangenheiten sind dir eingepflanzt', 'Titel'),
    ('persoenlichkeiten', 'Arthur Schnitzler', 'Erzählung „Leutnant Gustl“', 'schickt sich', 'Titel'),
    ('persoenlichkeiten', 'Adalbert Stifter', 'Briefe an seine Frau', 'Geliebte teure Gattin', 'Vertonung'),
]
THEMES = [
    ('genuss', 'Wo der Bartl den Most holt', 'Most – Sprüche, Gedichte, Kochrezept'),
    ('genuss', 'Blunzenknödel', 'aus „Kulinarium Vocale“'),
    ('genuss', 'Drei Kratere nur mische', 'Wein – „Weinregel des Dionysos“'),
    ('genuss', 'between thin slices', 'Sandwichrezept von Charlotte Mason'),
    ('genuss', 'Musikalisches Pralinchen', 'Pralinen'),
    ('bibel', 'Ich bin eine Blume auf den Wiesen', 'Hohelied'),
    ('bibel', 'Pfingstmesse', 'Texte der Heiligen Schrift'),
    ('bibel', 'Wenn sie schweigen', 'Lk 19,40'),
    ('bibel', 'Ich glaube, darum rede ich', 'Psalm 116'),
    ('bibel', 'so werden wir sein', 'Psalm 126'),
    ('bibel', 'Wer an mich glaubt', 'Text der Heiligen Schrift'),
    ('bibel', 'Ave Maria', 'Lk 1,28'),
    ('bibel', 'Preces ad Mariam', 'Marienanrufungen'),
]
def find(prefix):
    if prefix.startswith('#'): return [byid[prefix[1:]]]
    kp = key(prefix)
    hits = [w for w in works if key(w['title']).startswith(kp)] or [w for w in works if kp in key(w['title'])]
    if not hits: print('KONTEXT nicht gefunden:', prefix)
    return hits[:1]
for w in works: w['ctx'], w['rel'] = [], []
for cat, person, theirs, mine, art in REL:
    for w in find(mine):
        if cat not in w['ctx']: w['ctx'].append(cat)
        w['rel'].append((person, theirs, art))
for cat, mine, note in THEMES:
    for w in find(mine):
        if cat not in w['ctx']: w['ctx'].append(cat)
        w['rel'].append((None, note, None))
CTXNAME = {'komponisten': 'Komponisten und einzelne Werke', 'persoenlichkeiten': 'Persönlichkeiten', 'genuss': 'Lebens- und Genussmittel', 'bibel': 'Bibelstellen'}

# ---------- Diskographie ----------
EXTRA_WORK = {'Herzspur': '42', 'frei schwebend': '42'}
def dkind(d):
    l = d['label']; k = []
    if 'dvd' in d['media'] or 'DVD' in l: k.append('dvd')
    if re.search(r'\bCD\b|\+ ?[CP]\b|C ?\d{4}|\bSW 0\d|col legno|K & K|CSM|BAL-|einklang|TW A|PRIMA|Gradus', l): k.append('cd')
    if re.search(r'Rundfunk|ORF|Ö1|NDR|SWR|\bBR\b', l) and 'cd' not in k: k.append('rundfunk')
    if re.search(r'[Pp]rivater Mitschnitt|Mitschnitt Studio|Mitschitt', l): k.append('privat')
    return k
def dlabel(l):
    l = re.sub(r'\(R\s*(\+\s*C)?\s*\?*\s*\)|\(R\s*\)|\(R \+ C \?\?\?\?\)', '', l)
    l = l.replace('Ö1der', 'Ö1 der').replace('Mitschitt', 'Mitschnitt').replace('(R ', '(Aufnahme ').replace('(R+C ', '(Aufnahme + CD ').replace('(R + C ', '(Aufnahme + CD ')
    return re.sub(r'\s+', ' ', l).strip(' ·')
for d in disko:
    d['kind'] = dkind(d)
    d['label_n'] = dlabel(d['label'])
    if d['title'] in EXTRA_WORK: d['work'] = EXTRA_WORK[d['title']]
    if d['title'] == 'Gefülltes Gansl': d['href'] = 'werk-kulinarium-vocale.html'
    elif d['work'] in byid: d['href'] = byid[d['work']]['href']
    else: d['href'] = ''
for w in works: w['recs'] = [d for d in disko if d['work'] == w['id']]

# ---------- Termine aus aktuelles.html ----------
akt = rd('aktuelles.html')
EVENTS = {}
for a in re.findall(r'<article class="c-event"[^>]*data-work="([^"]+)"[^>]*>.*?</article>', akt, flags=re.S):
    pass
for m in re.finditer(r'(<article class="c-event"[^>]*data-work="([^"]+)"[^>]*>.*?</article>)', akt, flags=re.S):
    EVENTS.setdefault(m.group(2), []).append(m.group(1).replace(' data-older', ''))

# ---------- Werkseiten ----------
ARROW = '<svg viewBox="0 0 28 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 7h26M20 1l6 6-6 6"/></svg>'
EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>'
PRINT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 9V3h12v6M6 18H3v-8h18v8h-3M6 14h12v7H6z"/></svg>'
CAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg>'
SCHOOL_BADGE = f'<a class="c-badge c-badge--soft" href="gattung-schulen.html" data-acf="schulen">{CAP} Besonders für Schulen und Schüler geeignet</a>'
VERLAGSSEITE = {'Doblinger': 'https://www.doblinger.at', 'Universal Edition': 'https://www.universaledition.com', 'Sessler': 'https://www.sesslerverlag.at', 'Peters': 'https://www.edition-peters.de'}

shell = rd('werk-musterwerk-eigenverlag.html')
pre, rest = shell.split('  <main id="main" class="l-split__main">', 1)
post = rest.split('  </main>', 1)[1]

def ua_html(u):
    lines = u.split('\n')
    date = lines[0] if lines and re.match(r'[\d.]+$', lines[0]) else ''
    ort = next((l[4:].strip() for l in lines if l.startswith('Ort:')), '')
    perf = next((l.split(':', 1)[1].strip() for l in lines if l.startswith('Interpret')), '')
    other = [l for l in lines if l and l != date and not l.startswith(('Ort:', 'Interpret'))]
    first = ', '.join(x for x in [date, ort] if x)
    out = E(first)
    if perf: out += '<br>' + E(perf)
    if other: out += '<br><span class="u-muted">' + E(' '.join(other)) + '</span>'
    return out

def movements(saetze):
    items = ''
    for num, title, c3, c4 in saetze:
        extra = ''.join(f'<span class="c-movements__text">{E(x)}</span>' for x in (c3,) if x)
        dur = f'<span class="c-movements__dur">{E(c4)}</span>' if c4 else ''
        items += f'<li class="c-movements__item"><span class="c-movements__num">{E(num)}</span><span class="c-movements__title">{E(title)}{extra}</span>{dur}</li>'
    return items

def kind_label(d):
    return {'cd': 'CD', 'dvd': 'DVD', 'rundfunk': 'Rundfunk', 'privat': 'Mitschnitt'}.get((d['kind'] or ['privat'])[0], 'Aufnahme')

def page(w):
    g = w['gattung']; gname = GNAME[g]
    t = w['t']; plain_t = strip_q(t).rstrip('“')
    subline = ' · '.join(w['subs'])
    sub_html = E(subline + (f' ({w["year"]})' if w['year'] else '')) if (subline or w['year']) else ''
    badges = f'<span class="c-badge c-badge--outline" data-acf="gattung">{gname}</span>' + (SCHOOL_BADGE if w['school'] else '')
    facts = f'<dt>Entstehung</dt><dd data-acf="entstehungsjahr">{E(w["year"])}</dd>'
    if w['dur']: facts += f'<dt>Dauer</dt><dd data-acf="dauer">ca. {E(w["dur"])}</dd>'
    if w['bes_text']: facts += f'<dt>Besetzung</dt><dd data-acf="besetzung">{"<br>".join(E(x) for x in w["bes_text"])}</dd>'
    if w['libretto']: facts += f'<dt>Libretto</dt><dd data-acf="libretto">{E(" · ".join(w["libretto"]))}</dd>'
    for u in w['ua']: facts += f'<dt>Uraufführung</dt><dd data-acf="urauffuehrung">{ua_html(u)}</dd>'
    for e in w['ea']:
        dt = e['kind'] or 'Erstaufführung'
        dd = E(', '.join(x for x in [e['date'], e['place']] if x)) + (('<br>' + E(e['perf'])) if e['perf'] else '')
        facts += f'<dt>{E(dt)}</dt><dd data-acf="erstauffuehrungen">{dd}</dd>'
    if w['widmung']: facts += f'<dt>Widmung</dt><dd data-acf="widmung">{E(" · ".join(w["widmung"]))}</dd>'
    if w['auftrag']: facts += f'<dt>Auftraggeber</dt><dd data-acf="auftraggeber">{E(" · ".join(w["auftrag"]))}</dd>'
    facts += f'<dt>Verlag</dt><dd data-acf="verlag">{E(w["verlag_name"])}</dd>'

    yt = [l for p in w['texts'] for l in p['links'] if 'youtube.com/watch' in l or 'youtu.be/' in l]
    texts = [quotes(p['t']) for p in w['texts'] if not re.fullmatch(r'https?://\S+', p['t'])]
    has_audio = bool(w['recs']); has_video = bool(yt) or any('dvd' in d['kind'] for d in w['recs'])

    if w['eigen']:
        primary = f'<a class="c-btn c-btn--primary" href="#anfrage">Noten{", Audio oder Video" if has_audio else ""} anfragen {ARROW}</a>'
    else:
        primary = (f'<a class="c-btn c-btn--primary" href="{E(w["bestell"])}" target="_blank" rel="noopener">Beim Verlag bestellen {EXT}</a>' if w['bestell']
                   else '<a class="c-btn c-btn--primary" href="#bezug">Bezugsquelle {ARROW}</a>'.replace('{ARROW}', ARROW))
    out = f'''  <main id="main" class="l-split__main">
    <p class="c-motto" aria-hidden="true">… was uns anrührt, dich und mich …</p>
    <div class="l-split__main-inner">
<nav class="c-subnav" aria-label="Unterbereiche"><a class="c-subnav__link is-active" href="werk.html" aria-current="page">Werke</a><a class="c-subnav__link" href="diskographie.html">Diskographie</a><a class="c-subnav__link" href="kontexte.html">Kontexte</a></nav>
<ol class="c-breadcrumb"><li><a href="werk.html">Zum Werk</a></li><li><a href="gattung-{g}.html">{gname}</a></li><li>{E(plain_t if len(plain_t) < 40 else plain_t[:38] + "…")}</li></ol>
<!-- Inhalte übernommen von der bisherigen Website (Stand 2025/26) · ACF-Feldgruppe "Werk" (WERK-FELDER.md) -->
<header class="c-page-head">
  <h1 class="c-page-head__title" data-acf="post_title">{E(t)}</h1>
  {f'<p class="p-work-head__sub" data-acf="untertitel">{sub_html}</p>' if sub_html else ''}
  <div class="p-work-head__badges">{badges}</div>
</header>
<div class="p-work-intro p-work-intro--noimg">
<dl class="c-facts">{facts}</dl>
</div>
<div class="p-work-actions">
  <button class="c-btn c-btn--outline" type="button" onclick="window.print()">{PRINT} Als PDF speichern</button>
</div>
'''
    if texts:
        out += '<section class="c-block">\n  <div class="c-block__head c-block__head--label"><h2>Einführungstext</h2></div>\n  <div class="c-prose" data-acf="einfuehrungstext">' + ''.join(f'<p>{E(p).replace(chr(10), "<br>")}</p>' for p in texts) + '</div>\n</section>\n'
    if w['saetze']:
        head = 'Lieder' if g == 'vokalwerke' and 'Lied' in subline else 'Sätze'
        out += f'<section class="c-block">\n  <div class="c-block__head"><h2>{head}</h2></div>\n  <ol class="c-movements" data-acf="saetze">{movements(w["saetze"])}</ol>\n</section>\n'
    if w['recs'] or yt:
        items = ''
        for v in yt:
            vid = re.search(r'(?:v=|youtu\.be/)([\w-]{6,})', v).group(1)
            items += f'''<li class="c-recording c-recording--oeffentlich">
  <span class="c-recording__type">Video</span>
  <div class="c-recording__body"><p class="c-recording__label">YouTube</p></div>
  <div class="c-video c-recording__video" data-video="{vid}" role="button" tabindex="0" aria-label="Video abspielen">
  <img src="assets/img/placeholder-watch.jpg" alt="" width="720" height="480">
  <div class="c-video__play"><span class="c-video__btn"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg></span><span class="c-video__note">Mit dem Abspielen wird eine Verbindung zu YouTube hergestellt.</span></div>
</div>
</li>'''
        for d in w['recs']:
            typ = 'video' if 'dvd' in d['kind'] else 'audio'
            items += f'''<li class="c-recording c-recording--anfrage">
  <span class="c-recording__type">{kind_label(d)}</span>
  <div class="c-recording__body"><p class="c-recording__label">{E(d["label_n"] or "Aufnahme")}</p><p class="c-recording__performers">{E(d["perf"])}</p></div>
  <a class="c-recording__request" href="#anfrage" data-anfrage="{typ}">Auf Anfrage {ARROW}</a>
</li>'''
        out += f'<section class="c-block">\n  <div class="c-block__head"><h2>Audio &amp; Video</h2><a class="c-link-arrow" href="diskographie.html">Diskographie {ARROW}</a></div>\n  <ul class="c-recordings">{items}</ul>\n</section>\n'
    if w['press']:
        qs = ''.join(f'<blockquote class="c-quote c-quote--boxed"><p class="c-quote__text">„{E(quotes(q["text"].strip(chr(34) + "„“ "))).replace(chr(10), "<br>")}“</p>' + (f'<cite class="c-quote__author">{E(q["src"])}</cite>' if q['src'] else '') + '</blockquote>' for q in w['press'])
        out += f'<section class="c-block">\n  <div class="c-block__head"><h2>Pressestimmen</h2></div>\n  <div class="c-press">{qs}</div>\n</section>\n'
    if w['ctx']:
        chips = ''.join(f'<a class="c-chip" href="kontexte.html#{c}">{CTXNAME[c].replace(" und einzelne Werke", "")}</a>' for c in w['ctx'])
        out += f'<section class="c-block">\n  <div class="c-block__head"><h2>Kontexte</h2><a class="c-link-arrow" href="kontexte.html">Alle Kontexte {ARROW}</a></div>\n  <div class="c-chips" data-acf="kontext">{chips}</div>\n</section>\n'
    # Feedback Helmut: keine vergangenen Aufführungen auf der Werkseite → nur kommende (WP: Datum >= heute)
    import datetime
    today = datetime.date.today().isoformat()
    ev = [a for a in EVENTS.get(w['slug'], []) if re.search(r'data-acf="datum">([\d-]+)<', a).group(1) >= today][::-1][:5]
    if ev:
        out += f'<section class="c-block" id="auffuehrungen">\n  <div class="c-block__head"><h2>Kommende Aufführungen</h2><a class="c-link-arrow" href="aktuelles.html">Alle Termine {ARROW}</a></div>\n  <div class="c-events c-events--compact">' + ''.join(ev) + '</div>\n</section>\n'
    form_fields = ''
    if not w['eigen']:
        vname = w['verlag_name'].split(',')[0]
        site = next((u for k, u in VERLAGSSEITE.items() if k in vname), '')
        out += f'''<section class="p-request p-request--publisher" id="bezug">
  <h2>Erhältlich bei {E(vname)}</h2>
  <p class="u-muted">Dieses Werk ist bei {E(w["verlag_name"])} erschienen. Noten und Aufführungsmaterial erhalten Sie direkt beim Verlag.</p>
  <div class="p-work-actions">
    {f'<a class="c-btn c-btn--primary" href="{E(w["bestell"])}" target="_blank" rel="noopener">Zur Bestellseite {EXT}</a>' if w['bestell'] else ''}
    {f'<a class="c-btn c-btn--outline" href="{site}" target="_blank" rel="noopener">Website des Verlags {EXT}</a>' if site else ''}
  </div>
</section>
'''
    show_form = w['eigen'] or has_audio or has_video
    if show_form:
        opts = []
        if w['eigen']: opts.append(('noten', 'Noten', True))
        if has_audio: opts.append(('audio', 'Audio', not w['eigen']))
        if has_video: opts.append(('video', 'Video', False))
        checks = ''.join(f'<label class="c-check"><input type="checkbox" name="wunsch[]" value="{v}"{" checked" if c else ""}> <span>{l}</span></label>' for v, l, c in opts)
        h2 = ('Noten' + (', Audio oder Video' if has_audio else '') + ' anfragen') if w['eigen'] else 'Audio oder Video anfragen'
        intro = 'Dieses Werk ist im Eigenverlag (Edition Litmus) erschienen. Der Werktitel wird automatisch übernommen.' if w['eigen'] else 'Noten und Aufführungsmaterial erhalten Sie beim Verlag (siehe oben). Aufnahmen können Sie hier anfragen – der Werktitel wird automatisch übernommen.'
        out += f'''<section class="p-request" id="anfrage">
  <h2>{h2}</h2>
  <p class="u-muted">{intro}</p>
  <form class="c-form" data-validate action="#" method="post">
  <div class="c-field"><label class="c-field__label" for="f-werk">Werk</label><input class="c-input" id="f-werk" name="werk" type="text" value="{E(plain_t)}" readonly></div>
  {f'<fieldset class="c-field c-checks"><legend class="c-field__label">Ich interessiere mich für</legend><div class="c-checks__row">{checks}</div></fieldset>' if len(opts) > 1 else f'<input type="hidden" name="wunsch[]" value="{opts[0][0]}">'}
  <div class="c-form__row">
    <div class="c-field"><label class="c-field__label" for="f-name">Name <abbr title="Pflichtfeld">*</abbr></label><input class="c-input" id="f-name" name="name" type="text" autocomplete="name" required><span class="c-field__error">Bitte geben Sie Ihren Namen an.</span></div>
    <div class="c-field"><label class="c-field__label" for="f-mail">E-Mail <abbr title="Pflichtfeld">*</abbr></label><input class="c-input" id="f-mail" name="email" type="email" autocomplete="email" required placeholder="name@beispiel.at"><span class="c-field__error">Bitte geben Sie eine gültige E-Mail-Adresse an.</span></div>
  </div>
  <div class="c-field"><label class="c-field__label" for="f-nachricht">Nachricht</label><textarea class="c-textarea" id="f-nachricht" name="nachricht" rows="4" placeholder="z. B. geplanter Aufführungstermin, Besetzung, Anzahl der Stimmen …"></textarea></div>
  <div class="c-alert c-alert--error" data-form-error hidden role="alert">Bitte füllen Sie alle markierten Pflichtfelder aus.</div>
  <div class="c-alert" data-form-success hidden role="status">Vielen Dank! Ihre Anfrage wurde gesendet – Sie erhalten in Kürze eine Antwort.</div>
  <div class="c-form__actions c-form__actions--split">
    <label class="c-check"><input type="checkbox" name="dsgvo" required> <span>Ich habe die <a href="datenschutz.html">Datenschutzerklärung</a> gelesen und stimme der Verarbeitung meiner Daten zu.</span></label>
    <button class="c-btn c-btn--primary" type="submit">Anfrage senden {ARROW}</button>
  </div>
</form>
</section>
'''
    out += f'''
<p class="p-work-back"><a class="c-link-arrow c-link-arrow--back" href="gattung-{g}.html">{ARROW} Alle Werke: {gname}</a></p>
    </div>
'''
    head = re.sub(r'<title>.*?</title>', f'<title>{E(plain_t)} | Helmut Schmidinger</title>', pre, count=1)
    head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(plain_t + (" – " + subline if subline else ""))}">', head, count=1)
    head = re.sub(r'<body class="[^"]*">', f'<body class="page-werk-{w["slug"]} page-werk-muster">', head, count=1)
    return head + out + '  </main>' + post

for w in works:
    wr(w['href'], page(w))

# ---------- Listen ----------
SCHOOL = f'<span class="c-badge c-badge--soft">{CAP} Besonders für Schulen und Schüler geeignet</span>'
def row(w, ctx_attr, badges='', meta=True, text='', dur=True, attrs_extra=''):
    attrs = f' data-year="{w["y"]}" data-title="{E(strip_q(w["t"]))}"' + attrs_extra
    if w.get('besetzung'): attrs += f' data-besetzung="{w["besetzung"]}"'
    attrs += f' data-school="{int(w["school"])}" data-context="{ctx_attr}"'
    b = badges + (SCHOOL if w['school'] else '')
    o = f'<article class="c-work-row"{attrs}>\n  <div class="c-work-row__main">\n    <h3 class="c-work-row__title"><a class="c-event__link" href="{w["href"]}">{E(w["t"])}</a></h3>\n'
    if w['subs']: o += f'    <p class="c-work-row__sub">{E(" · ".join(w["subs"]))}</p>\n'
    if text: o += f'    <p class="c-work-row__text">{text}</p>\n'
    if b: o += f'    <div class="c-work-row__badges">{b}</div>\n'
    o += '  </div>\n'
    if meta:
        o += f'  <p class="c-work-row__meta u-mb-0"><small>Jahr</small>{E(w["year"])}</p>\n'
        if dur: o += f'  <p class="c-work-row__meta u-mb-0"><small>Dauer</small>{("ca. " + w["dur"]) if w["dur"] else "—"}</p>\n'
    return o + f'  <span class="c-work-row__arrow" aria-hidden="true">{ARROW}</span>\n</article>\n'

# Werke mit eigener Seite, die auf der alten Website fehlen → bestehende Zeilen behalten
EXTRA = {}
for f, g, needle in [('gattung-orchesterwerke.html', 'orchesterwerke', 'werk-22-kreuzer'), ('gattung-vokalwerke.html', 'vokalwerke', 'werk-kulinarium-vocale')]:
    for a in re.findall(r'<article class="c-work-row[^"]*"[^>]*>.*?</article>\n', rd(f), flags=re.S):
        if needle in a: EXTRA.setdefault(g, []).append(a)
assert len(EXTRA) == 2, EXTRA.keys()

def by_year(ws): return sorted(ws, key=lambda w: (-w['y'], key(strip_q(w['t']))))
LIST_RX = r'(<div class="c-works" data-work-list>\n).*?(    </div>\n    <div class="c-empty")'
counts = {}
for g in GNAME:
    ws = by_year([w for w in works if w['gattung'] == g])
    extra = EXTRA.get(g, [])
    counts[g] = len(ws) + len(extra)
    f = f'gattung-{g}.html'
    body = ''.join(extra) + ''.join(row(w, ' '.join(w['ctx'])) for w in ws)
    s, n = re.subn(LIST_RX, lambda m: m.group(1) + body + m.group(2), rd(f), flags=re.S)
    assert n == 1, f
    wr(f, s)
ws = by_year([w for w in works if w['school']])
counts['schulen'] = len(ws)
body = ''.join(row(w, ' '.join(w['ctx']), badges=f'<span class="c-badge c-badge--outline">{GNAME[w["gattung"]]}</span>') for w in ws)
s, n = re.subn(LIST_RX, lambda m: m.group(1) + body + m.group(2), rd('gattung-schulen.html'), flags=re.S)
assert n == 1
wr('gattung-schulen.html', s)

for f in [os.path.basename(x) for x in glob.glob(K + 'gattung-*.html')]:
    s = rd(f)
    for g, c in counts.items():
        s = re.sub(r'(href="gattung-%s\.html"[^>]*>[^<]*<span>)\d*(</span>)' % g, r'\g<1>%d\2' % c, s)
    wr(f, s)
s = rd('werk.html')
for g, c in counts.items():
    s = re.sub(r'(href="gattung-%s\.html"><h3 class="c-cat-card__title">[^<]*</h3><span class="c-cat-card__foot"><span class="c-cat-card__count">)[^<]*' % g,
               r'\g<1>%s' % (f'{c} Werke' if c != 1 else '1 Werk'), s)
# Instrumente
ichips, irows = '', ''
for k, label, _ in INSTR:
    n = sum(1 for w in works if k in w['instr'])
    if n: ichips += f'<button class="c-chip" type="button" aria-pressed="false" data-context="{k}" data-label="Werke mit {label}">{label} <span class="c-chip__count">{n}</span></button>'
for w in sorted([w for w in works if w['instr']], key=lambda w: key(strip_q(w['t']))):
    irows += row(w, ' '.join(w['instr']), badges=f'<span class="c-badge c-badge--outline">{GNAME[w["gattung"]]}</span>', dur=False)
s, n1 = re.subn(r'(<div class="c-chips" data-context-chips role="group" aria-label="Instrument wählen">).*?(</div>)', lambda m: m.group(1) + ichips + m.group(2), s, count=1, flags=re.S)
s, n2 = re.subn(r'(<div class="c-works c-works--instr" data-context-list hidden>\n).*?(</div>\n</section>)', lambda m: m.group(1) + irows + m.group(2), s, count=1, flags=re.S)
assert n1 == n2 == 1
wr('werk.html', s)

# Kontexte
KOMP = {p for c, p, *_ in REL if c == 'komponisten'}
SURNAME = {'Felix Mendelssohn Bartholdy': 'Mendelssohn Bartholdy', 'Kaiser Maximilian I.': 'Maximilian I.', 'Gregorianik': 'Gregorianik',
           'Johann Wolfgang von Goethe': 'Goethe', 'Ludwig van Beethoven': 'Beethoven'}
def sortname(p): return SURNAME.get(p, p.split()[-1]) + ', ' + p
ws = sorted([w for w in works if w['ctx']], key=lambda w: key(strip_q(w['t'])))
cchips = f'<button class="c-chip is-active" type="button" aria-pressed="true" data-context="alle" data-label="Alle Kontexte">Alle <span class="c-chip__count">{len(ws)}</span></button>'
for c in CTXNAME:
    n = sum(1 for w in ws if c in w['ctx'])
    lab = CTXNAME[c]
    cchips += f'<button class="c-chip" type="button" aria-pressed="false" data-context="{c}" data-label="{CTXNAME[c]}">{lab} <span class="c-chip__count">{n}</span></button>'
crows = ''
for w in ws:
    parts = []
    for person, theirs, art in w['rel']:
        if person: parts.append(f'<strong>{E(person)}</strong>' + (f': {E(theirs)}' if theirs else '') + f' – {E(art)}')
        else: parts.append(E(theirs))
    sort_attr = ''.join(f' data-sort-{c}="{E(sortname(next(p for p, _, a in w["rel"] if p and (c == "komponisten") == (a is not None and p in KOMP))))}"' for c in ('komponisten', 'persoenlichkeiten') if c in w['ctx'])
    crows += row(w, ' '.join(w['ctx']), attrs_extra=sort_attr, badges=''.join(f'<span class="c-badge c-badge--outline">{CTXNAME[c]}</span>' for c in w['ctx']), text='<br>'.join(parts))
s = rd('kontexte.html')
s, n1 = re.subn(r'(<div class="c-chips" data-context-chips role="group" aria-label="Kontext wählen">).*?(</div>)', lambda m: m.group(1) + cchips + m.group(2), s, count=1, flags=re.S)
s, n2 = re.subn(r'(<div class="c-works" data-context-list>\n).*?(</div>\n    </div>\n  </main>)', lambda m: m.group(1) + crows + m.group(2), s, count=1, flags=re.S)
assert n1 == n2 == 1
wr('kontexte.html', s)

# Diskographie
LABEL = {'cd': 'CD', 'dvd': 'DVD', 'rundfunk': 'Rundfunkmitschnitt', 'privat': 'Privater Mitschnitt'}
drows, dn = '', {k: 0 for k in LABEL}
for d in sorted(disko, key=lambda d: key(strip_q(nice_title(d['title'])))):
    for x in d['kind']: dn[x] += 1
    t = E(nice_title(d['title']))
    title = f'<a class="c-event__link" href="{d["href"]}">{t}</a>' if d['href'] else t
    text = ' · '.join(E(x) for x in [d['perf'], d['label_n']] if x)
    badges = ''.join(f'<span class="c-badge c-badge--outline">{LABEL[x]}</span>' for x in d['kind'])
    drows += (f'<article class="c-work-row c-work-row--disc" data-context="{" ".join(d["kind"])}">\n  <div class="c-work-row__main">\n'
              f'    <h3 class="c-work-row__title">{title}</h3>\n' + (f'    <p class="c-work-row__sub">{E(quotes(d["sub"]))}</p>\n' if d['sub'] else '')
              + (f'    <p class="c-work-row__text">{text}</p>\n' if text else '') + (f'    <div class="c-work-row__badges">{badges}</div>\n' if badges else '')
              + '  </div>\n' + (f'  <span class="c-work-row__arrow" aria-hidden="true">{ARROW}</span>\n' if d['href'] else '') + '</article>\n')
dchips = f'<button class="c-chip is-active" type="button" aria-pressed="true" data-context="alle" data-label="Alle Aufnahmen">Alle <span class="c-chip__count">{len(disko)}</span></button>'
for k, lab in LABEL.items():
    dchips += f'<button class="c-chip" type="button" aria-pressed="false" data-context="{k}" data-label="{lab}">{lab} <span class="c-chip__count">{dn[k]}</span></button>'
s = rd('diskographie.html')
s, n1 = re.subn(r'(<div class="c-chips" data-context-chips role="group" aria-label="Art der Aufnahme wählen">).*?(</div>)', lambda m: m.group(1) + dchips + m.group(2), s, count=1, flags=re.S)
s, n2 = re.subn(r'(<div class="c-works" data-context-list>\n).*?(</div>\n    </div>\n  </main>)', lambda m: m.group(1) + drows + m.group(2), s, count=1, flags=re.S)
assert n1 == n2 == 1
wr('diskographie.html', s)

json.dump(works, open(SP + 'works_built.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('Werkseiten', len(works), 'Gattungen', counts)
print('Instrumente', {k: sum(1 for w in works if k in w['instr']) for k, _, _ in INSTR})
print('Kontexte', len(ws), 'Disko', len(disko), dn, 'ohne Art', [d['title'] for d in disko if not d['kind']])
