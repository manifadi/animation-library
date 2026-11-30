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
    var other = CMP.path + page + location.hash;
    var bar = document.createElement('nav');
    bar.className = 'v-ab';
    bar.setAttribute('aria-label', 'Vergleich vorher / nachher');
    bar.innerHTML = '<span>Stand</span>' + ['Vorher', 'Nachher'].map(function (x) {
      return x === CMP.self ? '<a aria-current="true">' + x + '</a>' : '<a href="' + other + '">' + x + '</a>';
    }).join('');
    document.body.appendChild(bar);
  });
})();
