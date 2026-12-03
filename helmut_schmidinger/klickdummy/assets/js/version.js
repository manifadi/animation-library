/* ==========================================================================
   Darstellung + Vorher/Nachher-Vergleich (nur Klickdummy – nicht ins WordPress-Theme übernehmen)
   - lädt das Design (assets/css/version-b.css, Unslop-Durchgang)
   - Datum in Terminlisten einheitlich „10. Nov. 2026“
   - Umschalter „Stand: Vorher | Nachher“ unten links → dieselbe Seite im anderen Stand
   Frühere Design-Varianten (Startseiten A–D, Version C): helmut_schmidinger/_archiv/
   ========================================================================== */
(function () {
  var CMP = { self: 'Nachher', path: '../klickdummy-vorher/' };
  document.documentElement.setAttribute('data-version', 'b');
  document.write('<link rel="stylesheet" href="assets/css/version-b.css">');

  var MONTHS = ['Jän.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.c-event__date').forEach(function (el) {
      var t = el.firstChild;
      if (!t || t.nodeType !== 3) return;
      var d = t.nodeValue.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!d) return;
      el.closest('.c-event').setAttribute('data-date', d[0]);
      t.nodeValue = (+d[3]) + '. ' + MONTHS[+d[2] - 1] + ' ' + d[1];
    });

    var page = location.pathname.split('/').pop() || 'index.html';
    // Seiten, die es im Vorher-Stand nicht gibt (z. B. neue Werkseiten) → nächstliegende Übersicht
    var VORHER = ['aktuelles.html','biographie.html','datenschutz.html','diskographie.html','gattung-bearbeitungen.html','gattung-ensemble.html','gattung-kammermusik.html','gattung-musiktheater.html','gattung-orchesterwerke.html','gattung-schulen.html','gattung-soloinstrumente-mit-orchester.html','gattung-solowerke.html','gattung-vokalwerke.html','impressum.html','index.html','kontakt.html','kontexte.html','preise.html','privates.html','styleguide.html','suche.html','termin-hilfe-mein-schueler-komponiert.html','termin-vom-alltagshoeren-zum-schoepferischen-hoeren.html','werk-22-kreuzer.html','werk-akrostichon.html','werk-als-fridolin-floete-floeten-ging.html','werk-anagrammophon.html','werk-begegnungszonen.html','werk-drei-kratere.html','werk-jet-set-trio.html','werk-kulinarium-vocale.html','werk-musterwerk-eigenverlag.html','werk-musterwerk-fremdverlag.html','werk-peter-und-der-wolf.html','werk-vier-gefiederte-worte.html','werk-was-macht-man-mit-einer-idee.html','werk-wo-der-bartl-den-most-holt.html','werk-zyklen.html','werk.html','zur-person.html'];
    var target = VORHER.indexOf(page) > -1 ? page : (/^werk-/.test(page) ? 'werk.html' : /^termin-/.test(page) ? 'aktuelles.html' : 'index.html');
    var other = CMP.path + target + (target === page ? location.hash : '');
    var bar = document.createElement('nav');
    bar.className = 'v-ab';
    bar.setAttribute('aria-label', 'Vergleich vorher / nachher');
    bar.innerHTML = '<span>Stand</span>' + ['Vorher', 'Nachher'].map(function (x) {
      return x === CMP.self ? '<a aria-current="true">' + x + '</a>' : '<a href="' + other + '">' + x + '</a>';
    }).join('');
    document.body.appendChild(bar);
  });
})();
