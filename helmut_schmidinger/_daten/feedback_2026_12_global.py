"""Feedback Helmut 15.12.2026 – seitenübergreifend: Footer + Motto mit Autor.
Idempotent: mehrfaches Ausführen ändert nichts weiter."""
import glob, os, re
K = '/Users/manuelfadljevic/Documents/_PERSONAL/animation-tryouts/helmut_schmidinger/klickdummy/'

OLD_BRAND = '    <p class="site-footer__brand">Helmut <span>Schmidinger</span></p>\n    <address class="site-footer__contact">Lannerstraße 27'
NEW_BRAND = '    <address class="site-footer__contact"><span class="site-footer__name">Helmut Schmidinger</span> <span aria-hidden="true">·</span> Lannerstraße 27'
OLD_COPY = '    <p class="u-mb-0">© 2026 Helmut Schmidinger</p>\n'
MOTTO_RX = re.compile(r'<p class="c-motto" aria-hidden="true">… was uns anrührt, dich und mich …</p>')
MOTTO = '<p class="c-motto" aria-hidden="true">… was uns anrührt, dich und mich …<span class="c-motto__author">Rainer Maria Rilke</span></p>'

n = {'brand': 0, 'copy': 0, 'motto': 0}
for f in sorted(glob.glob(K + '*.html')):
    s0 = s = open(f, encoding='utf-8').read()
    if OLD_BRAND in s:
        s = s.replace(OLD_BRAND, NEW_BRAND); n['brand'] += 1
    # © nur noch im Impressum (Feedback: sonst zu viel „HS“ im Footer)
    if OLD_COPY in s:
        s = s.replace(OLD_COPY, ''); n['copy'] += 1
    s, m = MOTTO_RX.subn(MOTTO, s); n['motto'] += m
    if s != s0: open(f, 'w', encoding='utf-8').write(s)
print(n)
