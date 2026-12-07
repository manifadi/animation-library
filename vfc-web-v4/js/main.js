// Website-Root = Ordner über js/main.js – für Links, die aus Unterordnern funktionieren müssen
const SITE_ROOT = new URL("../", document.currentScript ? document.currentScript.src : location.href);
(() => {
  const body = document.body;
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("nav");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const motion = !reduceMotion.matches;

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  /* ---------- Softscroll (Lenis) ---------- */

  const lenis = motion && window.Lenis
    ? new window.Lenis({ lerp: 0.085, autoRaf: true, stopInertiaOnNavigate: true })
    : null;

  // Alles, was am Scroll hängt, läuft über einen gemeinsamen Takt. Jeder Job misst nur und
  // gibt eine Schreib-Funktion zurück: erst messen alle, dann schreiben alle. So rechnet der
  // Browser das Layout pro Frame nur einmal statt nach jedem Job neu.
  const scrollJobs = [];
  const runScrollJobs = () => {
    const writes = scrollJobs.map((measure) => measure());
    writes.forEach((write) => write?.());
  };
  const onScrollFrame = (measure) => { scrollJobs.push(measure); measure()?.(); };
  let ticking = false;
  const requestJobs = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; runScrollJobs(); });
  };
  // Lenis meldet jeden Frame synchron, auch native Scrolls (Tastatur, Scrollbar)
  if (lenis) lenis.on("scroll", runScrollJobs);
  else window.addEventListener("scroll", requestJobs, { passive: true });
  window.addEventListener("resize", requestJobs);

  /* ---------- Burger-Menü ---------- */

  // Menü-Ablauf
  // Öffnen: 3 schwarze Balken von rechts nach links → Hauptpunkte gleiten versetzt aus ihrer Maske →
  // Pills blenden schnell nacheinander ein → „Most viewed“-Leiste mit weißem Curtain (CSS).
  // Schließen: alles rückwärts – Most viewed → Pills → Hauptpunkte → Balken → rote Leiste.
  const navBars = [...nav.querySelectorAll(".nav__bars span")];
  const NAV_BAR = 650, NAV_GAP = 90, NAV_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
  const moveNavBars = (from, to, reverse = false) => Promise.all(navBars.map((bar, i) => {
    bar.getAnimations().forEach((an) => an.cancel());
    const n = reverse ? navBars.length - 1 - i : i;
    return bar.animate([{ transform: from }, { transform: to }],
      // fill "both": auch während der Staffel-Verzögerung bleibt jeder Balken an seiner Startposition
      { duration: NAV_BAR, delay: n * NAV_GAP, easing: NAV_EASE, fill: "both" }).finished;
  }));

  // Hauptpunkte bekommen eine Maske; Verzögerungen für Punkte und Pills einmal setzen
  nav.querySelectorAll(".nav__main > li").forEach((group, g) => {
    const link = group.querySelector(".nav__link");
    if (link) {
      const text = link.textContent;
      link.innerHTML = `<span class="nav__mask"><span>${text}</span></span>`;
      link.style.setProperty("--d", `${(g * 0.09).toFixed(2)}s`);
    }
    group.querySelectorAll(".nav__chips > li").forEach((li, i) => {
      li.style.setProperty("--d", `${(0.3 + g * 0.09 + i * 0.04).toFixed(2)}s`);
    });
  });
  nav.querySelectorAll(".nav__mid .nav__chips > li").forEach((li) => li.style.setProperty("--d", "0.54s"));
  // Verzögerungen fürs Schließen (rückwärts): Pills + Most viewed sofort, Hauptpunkte ab 0,45 s
  const navGroups = [...nav.querySelectorAll(".nav__main > li")];
  const menuPills = navGroups.flatMap((g) => [...g.querySelectorAll(".nav__chips > li")]);
  menuPills.reverse().forEach((li, i) => li.style.setProperty("--dc", `${(i * 0.025).toFixed(3)}s`)); // gleichzeitig mit Most viewed
  navGroups.slice().reverse().forEach((g, i) => {
    g.querySelector(".nav__link")?.style.setProperty("--dc", `${(0.45 + i * 0.07).toFixed(2)}s`);
  });
  const NAV_CLOSE_BARS = 1050; // ab hier ziehen die Balken raus (Inhalt ist dann weg)

  // Curtain der „Most viewed“-Leiste: bei jedem Öffnen/Schließen eine zufällige CI-Farbe
  const CI = ["--lime", "--green", "--orange-nav", "--lila", "--yellow-nav", "--turquoise", "--pink"]; // ohne Rot
  let lastCI = "";
  const pickCI = () => {
    const pool = CI.filter((c) => c !== lastCI);
    lastCI = pool[Math.floor(Math.random() * pool.length)];
    nav.style.setProperty("--mid-c", `var(${lastCI})`);
  };

  // Leiste beim Öffnen: zufällig Gelb, Rot oder Pink (nie zweimal hintereinander dieselbe)
  const BAR_C = ["--yellow-nav", "--red", "--pink"];
  let lastBar = "";
  const pickBar = () => {
    const pool = BAR_C.filter((c) => c !== lastBar);
    lastBar = pool[Math.floor(Math.random() * pool.length)];
    document.documentElement.style.setProperty("--bar-c", `var(${lastBar})`);
    body.classList.toggle("bar-light", lastBar === "--yellow-nav");
  };

  let navToken = 0; // verhindert, dass ein altes Öffnen/Schließen ein neueres überschreibt

  function openNav() {
    const token = ++navToken;
    nav.hidden = false;
    nav.querySelector(".nav__main").scrollTop = 0;
    nav.classList.remove("is-revealed", "is-closing", "is-mid");
    pickCI();
    body.classList.remove("nav-bar-out");
    if (!body.classList.contains("nav-open")) pickBar();
    nav.classList.add("is-open");
    body.classList.add("nav-open");
    lenis?.stop();
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Menü schließen");
    const reveal = () => { if (token === navToken) nav.classList.add("is-revealed"); };
    if (!motion) {
      navBars.forEach((bar) => { bar.style.transform = "none"; });
      nav.classList.add("is-mid");
      reveal();
    } else {
      moveNavBars("translateX(101%)", "translateX(0)");
      setTimeout(reveal, NAV_BAR); // Inhalt startet, sobald der erste Balken liegt
      setTimeout(() => { if (token === navToken) nav.classList.add("is-mid"); }, 500); // „Most viewed“
    }
    const first = nav.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  }

  // instant: ohne Animation (z. B. hinter dem Seitenwechsel-Vorhang)
  function closeNav({ returnFocus = true, instant = false } = {}) {
    const token = ++navToken;
    const wasRevealed = nav.classList.contains("is-revealed");
    nav.classList.remove("is-open");
    lenis?.start();
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Menü öffnen");
    const done = () => {
      if (token !== navToken) return;
      navBars.forEach((bar) => { bar.getAnimations().forEach((an) => an.cancel()); bar.style.transform = ""; });
      nav.classList.remove("is-revealed", "is-closing", "is-mid");
      nav.hidden = true;
    };
    if (instant || !motion) {
      body.classList.remove("nav-open", "nav-bar-out");
      done();
    } else {
      // 1. Farbige Leiste fährt sofort raus → 2. Inhalt rückwärts (CSS: .is-closing) → 3. Balken nach rechts raus
      body.classList.add("nav-bar-out");
      pickCI();
      nav.classList.add("is-closing");
      nav.classList.remove("is-revealed", "is-mid");
      setTimeout(() => {
        if (token !== navToken) return;
        moveNavBars("translateX(0)", "translateX(101%)", true).then(() => {
          if (token !== navToken) return;
          body.classList.remove("nav-open", "nav-bar-out");
          done();
        });
      }, wasRevealed ? NAV_CLOSE_BARS : 0);
    }
    if (returnFocus) toggle.focus({ preventScroll: true });
  }

  const isOpen = () => nav.classList.contains("is-open");

  toggle.addEventListener("click", () => (isOpen() ? closeNav() : openNav()));

  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") { closeNav(); return; }
    // Fokus innerhalb von Menü + Toggle halten
    if (e.key === "Tab") {
      const items = [toggle, ...nav.querySelectorAll("a, button")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Klick auf einen Anker im Menü schließt das Menü (mit Bewegung erledigt das der Vorhang)
  nav.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!motion && link && link.getAttribute("href").startsWith("#")) closeNav({ returnFocus: false });
  });

  /* ---------- Seitenwechsel: Vorhang aus drei Balken ---------- */

  // Klick auf einen Link: drei schwarze Balken ziehen von links rein (oben zuerst) und decken
  // die ganze Seite ab – inklusive Navigation rechts. Dann wird gesprungen bzw. die neue Seite geladen,
  // danach ziehen die Balken im selben Takt nach rechts raus.
  const root = document.documentElement;
  const pt = document.querySelector(".pt");
  const ptBars = pt ? [...pt.children] : [];
  const PT_DURATION = 650;
  const PT_GAP = 90;
  const PT_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
  let ptBusy = false;

  const moveBars = (from, to) => Promise.all(ptBars.map((bar, i) => bar.animate(
    [{ transform: from }, { transform: to }],
    { duration: PT_DURATION, delay: i * PT_GAP, easing: PT_EASE, fill: "forwards" },
  ).finished));

  const cover = () => {
    pt.classList.add("is-active");
    return moveBars("translateX(-101%)", "translateX(0)");
  };
  const uncover = () => {
    pt.classList.add("is-active");
    return moveBars("translateX(0)", "translateX(101%)").then(() => {
      root.classList.remove("pt-cover", "is-intro");
      ptBars.forEach((bar) => bar.getAnimations().forEach((a) => a.cancel()));
      pt.classList.remove("is-active");
    });
  };

  /* ---------- Ladebalken: 3-px-Linie oben, zeigt den ECHTEN Ladestand ---------- */

  // Gezählt wird, was nach dem Aufdecken sofort zu sehen ist: Schriften, Bilder im ersten
  // Bildschirm und sichtbare Videos (bis sie abspielbereit sind – mit Zwischenstand aus dem
  // Puffer). Die Linie gleitet weich zum echten Wert, es gibt kein künstliches Weiterkriechen.
  // Ist alles da, läuft sie sofort voll und blendet aus. Farbe bei jedem Laden zufällig –
  // die neue Seite übernimmt die Farbe der alten.
  const loadbar = document.querySelector(".loadbar");
  const lbFill = loadbar?.firstElementChild;
  const LB_C = ["--lime", "--green", "--orange-nav", "--lila", "--yellow-nav", "--turquoise", "--pink", "--red"];
  const LB_NAV = 0.15;   // Stand, mit dem eine verlinkte Seite startet (gleich wie in style.css)
  const LB_MAX_WAIT = 8000;
  const pickLoadColor = () => {
    const now = root.style.getPropertyValue("--lb-c").trim();
    const pool = LB_C.map((c) => `var(${c})`).filter((c) => c !== now);
    const c = pool[Math.floor(Math.random() * pool.length)];
    root.style.setProperty("--lb-c", c);
    return c;
  };
  const lbSet = (p) => { if (lbFill) lbFill.style.transform = `scaleX(${p.toFixed(4)})`; };
  const lbHide = () => loadbar?.classList.add("is-done");

  // Was geladen sein muss: je Eintrag eine Funktion, die 0…1 liefert
  const loadTasks = () => {
    const vh = window.innerHeight;
    const onScreen = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < vh && r.bottom > 0;
    };
    const tasks = [];
    let fontsDone = !document.fonts;
    document.fonts?.ready.then(() => { fontsDone = true; });
    tasks.push({ w: 1, get: () => (fontsDone ? 1 : 0) });
    [...document.images].filter(onScreen).forEach((img) => {
      tasks.push({ w: 1, get: () => (img.complete ? 1 : 0) });
    });
    // Videos wiegen mehr; Fortschritt = gepufferte Sekunden bis 3 s, fertig ab „abspielbereit“
    document.querySelectorAll("video").forEach((v) => {
      if (!onScreen(v)) return;
      let failed = false;
      v.addEventListener("error", () => { failed = true; }, { once: true });
      tasks.push({ w: 3, get: () => {
        if (failed || v.readyState >= 3 || v.networkState === 3) return 1;
        const d = v.duration;
        if (!v.buffered.length || !isFinite(d) || !d) return v.readyState >= 1 ? 0.15 : 0;
        return clamp(v.buffered.end(0) / Math.min(d, 3), 0, 0.95);
      } });
    });
    return tasks;
  };

  // Startet die Linie bei `from` und löst auf, sobald sie voll ist
  const trackLoad = (from) => new Promise((resolve) => {
    if (!lbFill) { resolve(); return; }
    loadbar.classList.remove("is-done");
    loadbar.classList.add("is-on");
    lbFill.style.transition = "none";
    const tasks = loadTasks();
    const total = tasks.reduce((n, t) => n + t.w, 0);
    const started = performance.now();
    let shown = from, last = 0;
    lbSet(shown);
    const tick = (now) => {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      const real = tasks.reduce((n, t) => n + t.w * t.get(), 0) / total;
      const done = real >= 1 || now - started > LB_MAX_WAIT;
      const target = done ? 1 : from + (1 - from) * real;
      // weich nachziehen, nie rückwärts; ist alles geladen, schnell voll
      shown = Math.max(shown, shown + (target - shown) * (1 - Math.exp(-dt * (done ? 14 : 6))));
      if (done && shown > 0.995) shown = 1;
      lbSet(shown);
      if (shown < 1) { requestAnimationFrame(tick); return; }
      lbHide();
      resolve();
    };
    requestAnimationFrame(tick);
  });

  const jumpTo = (target) => {
    // Auf Mobile liegt die Topbar über dem Inhalt
    // Ziel im (sticky) Footer, z. B. „Kontakt“: ganz ans Seitenende, dann liegt der Footer offen
    if (target.closest("footer")) {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
      else window.scrollTo(0, end);
      return;
    }
    const offset = -(parseFloat(getComputedStyle(document.getElementById("main")).paddingTop) || 0);
    if (lenis) lenis.scrollTo(target, { offset, immediate: true, force: true });
    else window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY + offset);
  };

  if (motion && pt) {
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.classList.contains("skip-link")) return;
      const href = link.getAttribute("href");
      const url = new URL(link.href, location.href);
      // mailto:, tel: und fremde Seiten ohne Vorhang
      if (!["http:", "https:", "file:"].includes(url.protocol) || url.origin !== location.origin) return;
      e.preventDefault();
      if (ptBusy) return; // Vorhang läuft schon
      ptBusy = true;

      if (href.startsWith("#")) {
        // Gleiche Seite: unter dem Vorhang springen. "#" (Platzhalter-Links) spielt nur den Vorhang.
        const target = href.length > 1 ? document.getElementById(decodeURIComponent(href.slice(1))) : null;
        cover()
          .then(() => {
            if (isOpen()) closeNav({ returnFocus: false, instant: true });
            if (target) jumpTo(target);
            return new Promise((resolve) => setTimeout(resolve, 120));
          })
          .then(uncover)
          .then(() => { ptBusy = false; });
        return;
      }

      // Andere Seite: zudecken, merken, laden. Die neue Seite startet verdeckt und deckt auf.
      // Sobald der Vorhang liegt, startet der Ladebalken (neue Farbe) – die neue Seite macht dort weiter.
      const lbColor = pickLoadColor();
      try {
        sessionStorage.setItem("vfc-pt", "1");
        sessionStorage.setItem("vfc-lb", lbColor);
      } catch (err) { /* privater Modus */ }
      cover().then(() => {
        // Anfrage läuft: Linie springt auf den Startwert der neuen Seite (die macht dort weiter)
        if (lbFill) {
          loadbar.classList.remove("is-done");
          loadbar.classList.add("is-on");
          lbFill.style.transition = "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)";
          lbSet(LB_NAV);
        }
        location.href = url.href;
      });
    });

    // Zurück-Button (bfcache): die Seite kommt noch verdeckt zurück
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      lbHide();
      if (!ptBars.some((bar) => bar.getAnimations().length)) return;
      uncover().then(() => { ptBusy = false; });
    });
  }

  // Ladeanimation: 0,5 s nur Schwarz → Logo gleitet hoch und schließt sich zum Smiley →
  // Smiley zwinkert → Smiley geht weg → 0,5 s Pause → Balken ziehen nach rechts ab.
  const INTRO_WAIT = 500;   // Schwarz am Anfang
  const INTRO_HOLD = 500;   // Pause nach dem Smiley, vor dem Page-Reveal
  const EXPO_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  const EXPO_IN = "cubic-bezier(0.7, 0, 0.84, 0)";
  const CURTAIN = PT_EASE;
  const playIntro = () => {
    const intro = document.querySelector(".intro");
    const logo = intro.querySelector(".intro__logo");
    const smiley = intro.querySelector(".intro__smiley");
    pt.classList.add("is-active");
    lenis?.stop();

    // 0–420 ms gleitet das Logo aus seiner Maske hoch, steht bis 650 ms und schließt sich bis
    // 1050 ms von beiden Seiten zur Mitte (Schnitt statt Stauchen, Buchstaben bleiben unverzerrt)
    logo.animate([
      { transform: "translateY(105%)", clipPath: "inset(0 0% 0 0%)", easing: EXPO_OUT },
      { transform: "translateY(0)", clipPath: "inset(0 0% 0 0%)", offset: 0.4 },
      { transform: "translateY(0)", clipPath: "inset(0 0% 0 0%)", easing: CURTAIN, offset: 0.62 },
      { transform: "translateY(0)", clipPath: "inset(0 50% 0 50%)" },
    ], { duration: 1050, delay: INTRO_WAIT, fill: "both" });

    // ab 850 ms, während sich das Logo schließt, ploppen die Smiley-Pixel auf
    intro.querySelectorAll(".intro__px").forEach((px, i) => px.animate(
      [{ transform: "scale(0)" }, { transform: "scale(1)" }],
      { duration: 360, delay: INTRO_WAIT + 850 + i * 35, easing: EXPO_OUT, fill: "both" },
    ));

    // 1450–1710 ms zwinkert das rechte Auge, danach kurz stehen lassen
    const wink = intro.querySelector(".intro__px--wink").animate(
      [{ transform: "scaleY(1)" }, { transform: "scaleY(0.15)", offset: 0.4 }, { transform: "scaleY(1)" }],
      { duration: 260, delay: INTRO_WAIT + 1450, easing: "ease-in-out" },
    );

    return wink.finished
      .then(() => new Promise((resolve) => setTimeout(resolve, 120)))
      .then(() => smiley.animate(
        [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.85)" }],
        { duration: 220, easing: EXPO_IN, fill: "forwards" },
      ).finished)
      .then(() => new Promise((resolve) => setTimeout(resolve, INTRO_HOLD)))
      .then(() => { lenis?.start(); });
  };

  // Beim ersten Laden: Ladeanimation. Über einen Vorhang-Link angekommen: aufdecken, sobald
  // die Seite geladen ist. Reveals starten erst dann, damit sie nicht verdeckt ablaufen.
  try { sessionStorage.removeItem("vfc-pt"); sessionStorage.removeItem("vfc-lb"); } catch (err) { /* privater Modus */ }
  // revealDone: Page-Reveal ist komplett durch (Balken sind raus)
  let revealDoneResolve;
  const revealDone = new Promise((r) => { revealDoneResolve = r; });
  const pageReady = new Promise((resolve) => {
    const intro = root.classList.contains("is-intro");
    if (!intro && !root.classList.contains("pt-cover")) { resolve(); revealDoneResolve(); return; }
    if (!motion || !pt) { root.classList.remove("pt-cover", "is-intro"); resolve(); revealDoneResolve(); return; }
    // Ladebalken: beim ersten Laden ab 0 (eigene Farbe), über einen Link ab dem Startwert
    if (intro || !root.style.getPropertyValue("--lb-c")) pickLoadColor();
    const loaded = trackLoad(intro ? 0 : LB_NAV);
    const open = () => { uncover().then(revealDoneResolve); resolve(); };
    // Erstes Laden: Ladeanimation spielt fertig, aufgedeckt wird, wenn auch alles geladen ist
    (intro ? Promise.all([playIntro(), loaded]) : loaded).then(open);
  });

  // Mit Anker angekommen (z. B. karriere.html#stellenangebote): Ziel ganz oben ausrichten –
  // auf Mobile liegt sonst die Topbar über dem Seitenanfang
  if (location.hash.length > 1) {
    let hashTarget = null;
    try { hashTarget = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (err) { /* ungültiger Anker */ }
    if (hashTarget) {
      const align = () => jumpTo(hashTarget);
      align();
      requestAnimationFrame(align);
      if (document.readyState !== "complete") window.addEventListener("load", () => requestAnimationFrame(align), { once: true });
    }
  }

  /* ---------- Projekt-Filter ---------- */

  const filters = document.querySelectorAll(".filter");
  const projects = document.querySelectorAll(".project, .job");   // Karriere: Jobs filtern wie Projekte
  const empty = document.getElementById("project-empty");

  // Hover-Füllung: startet an der Eintrittsseite, zieht sich zur Austrittsseite zurück
  // (Filter-Pills und Buttons mit .btn--flow)
  document.querySelectorAll(".btn--flow").forEach((b) => {
    const label = document.createElement("span");
    label.className = "btn__label";
    label.textContent = b.textContent;
    b.textContent = "";
    b.append(label);
    b.insertAdjacentHTML("beforeend", '<span class="btn__wave" aria-hidden="true"><span class="btn__fill"></span></span>');
    const wave = b.querySelector(".btn__wave");
    const fill = wave.firstChild;
    const side = (e) => { const r = b.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      fill.style.transition = "none";
      b.classList.remove("is-hover");
      wave.style.setProperty("--flip", side(e));
      void fill.offsetWidth;
      fill.style.transition = "";
      b.classList.add("is-hover");
    });
    b.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      wave.style.setProperty("--flip", side(e));
      b.classList.remove("is-hover");
    });
  });
  filters.forEach((btn) => {
    const wave = document.createElement("span");
    wave.className = "filter__wave";
    wave.setAttribute("aria-hidden", "true");
    wave.innerHTML = '<span class="filter__fill"></span>';
    btn.append(wave);
    const fill = wave.firstChild;
    const side = (e) => {
      const r = btn.getBoundingClientRect();
      return e.clientX < r.left + r.width / 2 ? -1 : 1; // -1 = links, 1 = rechts
    };
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      // ohne Übergang an die Eintrittsseite setzen, dann reinfließen lassen
      fill.style.transition = "none";
      btn.classList.remove("is-hover");
      wave.style.setProperty("--flip", side(e));
      void fill.offsetWidth;
      fill.style.transition = "";
      btn.classList.add("is-hover");
    });
    btn.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      // voll gefüllt sieht gespiegelt gleich aus → unsichtbar zur Austrittsseite drehen, dann raus
      wave.style.setProperty("--flip", side(e));
      btn.classList.remove("is-hover");
    });
  });
  // Projektübersicht: Headline, Text und Button unter den Projekten wechseln mit dem Filter
  // (Blindtext – echte Texte je Leistung hier eintragen; Links auf die jeweilige Landingpage)
  const LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";
  const LOREM2 = "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.";
  // Pfade relativ zum Website-Root (Ordner über js/), damit sie aus jeder Unterseite stimmen
  const TOPICS = {
    "brand-strategy": "leistungen/brandstrategy/brandstrategy.html",
    campaigning: "leistungen/brandcampaigning/brandcampaigning.html",
    "content-creation": "leistungen/contentcreation/contentcreation.html",
    "corporate-design": "leistungen/corporatedesign/corporatedesign.html",
    "digital-experience": "leistungen/digitalexperience/digitalexperience.html",
    "social-media": "leistungen/socialmedia/socialmedia.html",
    leadgenerierung: "leistungen/leadgenerierung/leadgenerierung.html",
    "employer-branding": "leistungen/employerbranding/employerbranding.html",
  };
  const topic = document.querySelector(".topic");
  const topicDefault = topic && {
    title: topic.querySelector(".topic__title").textContent,
    html: topic.querySelector(".case-more__body").innerHTML,
  };
  function updateTopic(key, btn) {
    if (!topic) return;
    const title = topic.querySelector(".topic__title");
    const body = topic.querySelector(".case-more__body");
    const more = topic.querySelector(".case-more");
    const toggle = topic.querySelector(".case-more__toggle");
    const link = topic.querySelector(".topic__btn");
    const all = key === "all";
    const name = btn.querySelector(".filter__label").textContent;
    title.textContent = all ? topicDefault.title : name;
    body.innerHTML = all ? topicDefault.html : `<p>${LOREM}</p><p>${LOREM2}</p>`;
    // Text wieder auf 3 Zeilen kürzen
    more.classList.remove("is-open");
    body.style.maxHeight = "";
    if (toggle) { toggle.hidden = false; toggle.setAttribute("aria-expanded", "false"); }
    // Button: Ziel = Landingpage der Leistung, Farbe = Farbe der Pill
    const label = all ? "Alle Leistungen" : `Mehr zu ${name}`;
    link.querySelector(".btn__label").textContent = label;
    link.href = all ? new URL("index.html#leistungen", SITE_ROOT).href : TOPICS[key] ? new URL(TOPICS[key], SITE_ROOT).href : "#";
    link.style.setProperty("--c", all ? "var(--red)" : btn.style.getPropertyValue("--c"));
    link.classList.toggle("is-all", all);
  }

  // projekte2: im großen ersten Projekt läuft das Projektvideo dauerhaft (nur in der Listenansicht)
  function syncHeroVideo() {
    const list = document.querySelector(".project-list--compact");
    if (!list) return;
    list.querySelectorAll(".project").forEach((li) => {
      const v = li.querySelector(".project__preview video");
      if (!v) return;
      const hero = li.classList.contains("is-featured") && !list.classList.contains("project-list--grid") && motion;
      if (hero) { v.preload = "auto"; v.play().catch(() => {}); }
      else if (!li.querySelector(".project__link.is-hover")) v.pause();
    });
  }

  // projekte2: „Filter“ öffnet ein schwarzes Panel mit den Pills und schiebt den Inhalt nach unten
  const filterPanel = document.querySelector(".filter-panel");
  const filterToggle = document.querySelector(".pbar__filter");
  function toggleFilterPanel(open) {
    if (!filterPanel) return;
    filterPanel.classList.toggle("is-open", open);
    filterToggle?.setAttribute("aria-expanded", String(open));
    filterPanel.inert = !open;
    setTimeout(requestJobs, 650);
  }
  if (filterPanel) {
    filterPanel.inert = true;
    filterToggle?.addEventListener("click", () => toggleFilterPanel(!filterPanel.classList.contains("is-open")));
  }

  // Projektübersicht: Liste mit „Mehr laden“ (data-paged) – Filter und Paging arbeiten zusammen
  const pagedList = document.querySelector(".project-list[data-paged]");
  const moreBtn = document.getElementById("load-more");
  let pageKey = "all";
  let pageLimit = pagedList ? Number(pagedList.dataset.initial) || 8 : 0;
  const applyPaging = () => {
    const items = [...pagedList.children];
    const match = items.filter((li) => pageKey === "all" || li.dataset.tags.split(" ").includes(pageKey));
    items.forEach((li) => { li.hidden = true; });
    match.forEach((li, i) => { li.hidden = i >= pageLimit; });
    // projekte2: das erste sichtbare Projekt wird groß gezeigt (Hero mit laufendem Video)
    items.forEach((li) => li.classList.toggle("is-featured", li === match[0]));
    syncHeroVideo();
    if (moreBtn) moreBtn.hidden = match.length <= pageLimit;
    if (empty) empty.hidden = match.length > 0;
    requestJobs();
  };
  if (pagedList) {
    // Zähler in den Filter-Pills aus der Liste berechnen
    filters.forEach((b) => {
      const c = b.querySelector(".filter__count");
      if (c) c.textContent = [...pagedList.children].filter((li) => li.dataset.tags.split(" ").includes(b.dataset.filter)).length;
    });
    moreBtn?.addEventListener("click", () => {
      pageLimit += Number(pagedList.dataset.step) || 4;
      applyPaging();
    });
    applyPaging();
  }

  // Ansicht Liste / Grid: Toggle-Schalter, schaltet per Klick sofort um (ohne Animation)
  document.querySelectorAll(".view-switch").forEach((sw) => sw.addEventListener("click", () => {
    const grid = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(grid));
    const list = document.querySelector(".project-list[data-paged]") || document.querySelector(".project-list");
    list.classList.toggle("project-list--grid", grid);
    // beim Umschalten ist alles sofort da (kein Curtain)
    list.querySelectorAll(".curtain").forEach((c) => c.classList.add("is-in", "no-anim"));
    // laufende Hover-Zustände beim Umschalten zurücksetzen
    list.querySelectorAll(".project__link.is-hover").forEach((l) => {
      l.classList.remove("is-hover", "is-preview");
      l.querySelector(".project__preview video")?.pause();
    });
    previewing = null;
    syncHeroVideo();
    requestJobs();
  }));

  // Mobile/Tablet: immer Grid (Schalter ist dort ausgeblendet); Desktop: wie am Schalter eingestellt
  const viewSwitch = document.querySelector(".view-switch");
  if (viewSwitch) {
    const mqMobile = window.matchMedia("(max-width: 1023.98px)");
    const applyView = () => {
      const list = document.querySelector(".project-list[data-paged]") || document.querySelector(".project-list");
      if (!list) return;
      const grid = mqMobile.matches || viewSwitch.getAttribute("aria-checked") === "true";
      if (list.classList.contains("project-list--grid") === grid) return;
      list.classList.toggle("project-list--grid", grid);
      list.querySelectorAll(".curtain").forEach((c) => c.classList.add("is-in", "no-anim"));
      syncHeroVideo();
      requestJobs();
    };
    applyView();
    mqMobile.addEventListener("change", applyView);
  }

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.filter;
      filters.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      // projekte2: gewählter Filter steht neben „Filter“, das Panel schließt sich wieder
      const activeLabel = document.querySelector(".pbar__active");
      if (activeLabel) {
        // Pill neben „Projekte“: gewählter Filter in seiner Farbe, ohne Filter „Alle“
        activeLabel.innerHTML = "";
        const chip = document.createElement("span");
        const all = key === "all";
        chip.className = all ? "chip chip--all" : "chip";
        chip.style.setProperty("--c", all ? "var(--ink)" : btn.style.getPropertyValue("--c"));
        chip.textContent = all ? "Alle" : btn.querySelector(".filter__label").textContent;
        activeLabel.append(chip);
      }
      if (filterPanel && key !== undefined) toggleFilterPanel(false);
      updateTopic(key, btn);
      if (pagedList) {
        pageKey = key;
        pageLimit = Number(pagedList.dataset.initial) || 8;
        applyPaging();
        return;
      }
      let visible = 0;
      projects.forEach((p) => {
        const show = key === "all" || p.dataset.tags.split(" ").includes(key);
        p.hidden = !show;
        if (show) visible++;
      });
      if (empty) empty.hidden = visible > 0;
      requestJobs();
    });
  });

  /* ---------- Text-Reveal: Wörter blenden gestaffelt ein (reiner Fade), beim Rausscrollen rückwärts wieder aus ---------- */

  // Ersetzt nur Textknoten; <br>, <svg> und Links bleiben erhalten. &nbsp; hält Wörter zusammen.
  // Ein Buchstaben-Roll (Footer-Links) gleitet als Ganzes, damit Hover und Reveal sich nicht stören.
  const wrapWord = (node) => {
    const w = document.createElement("span");
    const inner = document.createElement("span");
    w.className = "w";
    inner.className = "w__i";
    node.replaceWith(w);
    inner.append(node);
    w.append(inner);
    return w;
  };

  function splitText(el, { chars = false } = {}) {
    const words = [];
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (child.classList.contains("roll")) words.push(wrapWord(child));
          else if (!child.classList.contains("sr-only") && child.namespaceURI === "http://www.w3.org/1999/xhtml") walk(child);
          return;
        }
        if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
          if (!part) return;
          if (!part.trim()) { frag.append(" "); return; }
          const w = document.createElement("span");
          const inner = document.createElement("span");
          w.className = "w";
          inner.className = "w__i";
          if (chars) {
            for (const ch of part) {
              const c = document.createElement("span");
              c.className = "c";
              c.textContent = ch;
              inner.append(c);
            }
          } else {
            inner.textContent = part;
          }
          w.append(inner);
          frag.append(w);
          words.push(w);
        });
        child.replaceWith(frag);
      });
    };
    walk(el);
    return words;
  }

  // Footer-Texte sind einfach da (kein Einblenden) – hier ggf. weitere Selektoren für Wort-Reveals eintragen
  const REVEAL = [].join(", ");

  // Headlines (Hero, Projects, Culture): Reveal pro ZEILE – alle Wörter einer Zeile gleiten
  // gemeinsam aus ihrer Maske hoch (wie das Loader-Logo), Zeile für Zeile gestaffelt.
  const LINE_BLOCKS = [
    { block: ".hero__content", parts: ".hero__title" },   // Eyebrow + Smiley folgen danach (heroSequence)
    { block: ".case-hero__content", parts: ".case-hero__title" },   // Projektseite: Eyebrow + Tags folgen
    { block: ".service-hero__content", parts: ".card__title" },     // Leistungsseite
    { block: ".services-intro__text", parts: ".services-intro__title" }, // Leistungsübersicht
    { block: ".culture__content", parts: ".eyebrow, .culture__title" },
  ];
  const lineWords = new Map();
  const showLines = (block, on, base = 0) => {
    const words = lineWords.get(block) || [];
    // Zeilen jedes Mal frisch messen (Umbruch hängt von der Fensterbreite ab)
    const lines = [];
    let lastTop = null;
    words.forEach((w) => {
      const top = Math.round(w.getBoundingClientRect().top);
      if (lastTop === null || Math.abs(top - lastTop) > 4) { lines.push([]); lastTop = top; }
      lines[lines.length - 1].push(w);
    });
    lines.forEach((line, i) => {
      const n = on ? i : lines.length - 1 - i;
      const d = base + n * (on ? 0.12 : 0.06);
      line.forEach((w) => {
        w.style.setProperty("--d", `${d.toFixed(2)}s`);
        w.classList.toggle("is-in", on);
      });
    });
  };

  // Große Absätze mit data-fill füllen sich zusätzlich Zeichen für Zeichen (siehe unten)
  const fills = [...document.querySelectorAll("[data-fill]")];

  if (motion && "IntersectionObserver" in window) {
    const words = REVEAL ? [...document.querySelectorAll(REVEAL)].flatMap((el) => splitText(el)) : [];
    LINE_BLOCKS.forEach(({ block, parts }) => {
      const el = document.querySelector(block);
      if (!el) return;
      el.classList.add("lift");
      const targets = parts ? [...el.querySelectorAll(parts)] : [el];
      lineWords.set(el, targets.flatMap((t) => splitText(t)));
    });
    // Fill-Texte: Zeichen sofort sichtbar (grau) – kein Wort-Fade, nur das Dunkel-Füllen beim Scrollen
    fills.forEach((el) => splitText(el, { chars: true }).forEach((w) => w.classList.add("is-in")));
    body.classList.add("has-reveal");

    // Wörter sind „drin“, solange sie im Band zwischen 6 % oben und 24 % unten liegen.
    // Raus ist die Rein-Animation rückwärts: gleicher Versatz, aber vom letzten Wort zum ersten.
    const io = new IntersectionObserver((entries) => {
      const changed = entries.filter((entry) => entry.isIntersecting !== entry.target.classList.contains("is-in"));
      // Lesereihenfolge: oben vor unten, links vor rechts
      changed.sort((a, b) =>
        a.boundingClientRect.top - b.boundingClientRect.top ||
        a.boundingClientRect.left - b.boundingClientRect.left);
      const ins = changed.filter((entry) => entry.isIntersecting);
      const outs = changed.filter((entry) => !entry.isIntersecting).reverse();
      [ins, outs].forEach((group) => group.forEach((entry, n) => {
        entry.target.style.setProperty("--d", `${Math.min(n * 0.035, 0.6).toFixed(3)}s`);
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      }));
    }, { rootMargin: "-6% 0px -24% 0px" }); // startet erst, wenn der Text gut im Bild ist
    pageReady.then(() => words.forEach((w) => io.observe(w)));

    // Hero + Projects: Zeilen-Reveal beim Reinscrollen, rückwärts beim Rausscrollen
    const lineIO = new IntersectionObserver((entries) => entries.forEach((entry) => {
      const el = entry.target;
      el.classList.toggle("in-band", entry.isIntersecting);
      // Culture-Headline erst, wenn der Curtain gefallen ist
      if (el.matches(".culture__content")) { syncCultureText(); return; }
      // Hero: nur einmal – beim Zurückscrollen läuft nichts mehr
      if (el.matches(".hero__content, .case-hero__content, .service-hero__content, .services-intro__text")) {
        if (!entry.isIntersecting) return;
        lineIO.unobserve(el);
        el.classList.add("is-shown");
        showLines(el, true);
        heroSequence(el);
        return;
      }
      if (entry.isIntersecting !== el.classList.contains("is-shown")) {
        el.classList.toggle("is-shown", entry.isIntersecting);
        showLines(el, entry.isIntersecting);
      }
    }), { rootMargin: "-6% 0px -24% 0px" });
    pageReady.then(() => { const c = document.querySelector(".culture__content"); if (c) lineIO.observe(c); });
    // Hero: Headline-Zeilen → Eyebrow blendet ein → Smiley baut sich Pixel für Pixel auf
    // (Projektseite: statt Smiley blenden die Tags nacheinander ein)
    function heroSequence(el) {
      const eyebrow = el.querySelector(".eyebrow");
      const smiley = el.querySelector(".hero__smiley");
      const tags = el.querySelector(".tags");
      tags?.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--ci", i));
      // Leistungsseite: Pixel-Welle baut sich auf, danach blendet der Fließtext ein
      const wave = el.querySelector(".card__px");
      const body = el.querySelector(".card__body");
      wave?.querySelectorAll(".px__p").forEach((px, i) => px.style.setProperty("--k", i));
      // Leistungsseite: alles dichter hintereinander
      const fast = el.matches(".service-hero__content, .services-intro__text");
      setTimeout(() => eyebrow?.classList.add("is-shown"), fast ? 400 : 700);
      setTimeout(() => tags?.classList.add("is-shown"), 850);
      setTimeout(() => smiley?.classList.add("is-built"), 1200);
      setTimeout(() => wave?.classList.add("is-built"), fast ? 500 : 850);
      setTimeout(() => body?.classList.add("is-shown"), fast ? 650 : 1150);
    }
    // Hero-Text startet schon, während die Balken des Page-Reveals noch rausziehen
    pageReady.then(() => {
      const el = document.querySelector(".hero__content, .case-hero__content, .service-hero__content, .services-intro__text");
      // Leistungsseite startet sofort mit dem Page-Reveal, die anderen etwas später
      if (el) setTimeout(() => lineIO.observe(el), el.matches(".service-hero__content") ? 0 : 650);
    });

  }

  /* ---------- Große Absätze: Zeichen füllen sich beim Scrollen von grau zu dunkel ---------- */

  if (motion && body.classList.contains("has-reveal")) fills.forEach((lede) => {
    const chars = [...lede.querySelectorAll(".c")];
    const SOFT = 14; // so viele Zeichen breit ist der weiche Übergang
    const current = new Array(chars.length).fill(-1);
    onScrollFrame(() => {
      const r = lede.getBoundingClientRect();
      const vh = window.innerHeight;
      // Start: Oberkante bei 90 % Höhe · Ende: Unterkante bei 55 % Höhe
      const start = vh * 0.9;
      const end = vh * 0.55 - r.height;
      const head = clamp((start - r.top) / (start - end)) * (chars.length + SOFT);
      return () => chars.forEach((c, i) => {
        const f = Math.round(clamp((head - i) / SOFT) * 100) / 100;
        if (f === current[i]) return;
        current[i] = f;
        c.style.opacity = (0.3 + 0.7 * f).toFixed(2);
      });
    });
  });

  /* ---------- „View All Projects“: Fächer, der beim Scrollen zu einem Schriftzug verschmilzt ---------- */

  // Acht Ebenen: unten der volle Schriftzug, darüber sieben immer schmalere Streifen (jeweils der obere
  // Teil des Schriftzugs). Kommt der Block ins Bild, ist er aufgefächert; bis seine Mitte bei 55 %
  // der Fensterhöhe liegt, gleiten alle Ebenen weich auf eine Position und ergeben den normalen,
  // ruhigen Schriftzug in der Mitte der Box. Beim Hochscrollen fächert er wieder auf.
  // Die Box behält ihre Höhe – nichts darunter springt.
  const mqEcho = window.matchMedia("(max-width: 1023.98px)");
  document.querySelectorAll(".echo").forEach((echo) => {
    const slices = [...echo.querySelectorAll(".echo__slice")];
    // Einheiten der 1436er-Breite; Box 700 hoch, aufgefächert mit Luft zwischen den Ebenen. DOM oben = hinterste (oberste) Ebene.
    // „Our Moments“ (Über uns): Box höher, Ebenen viel weiter auseinander; gesteuert über die ganze Section
    const moments = echo.closest(".moments");
    // „Our Moments“: Box so hoch wie möglich, aber immer mit schwarzem Rand oben/unten im Fenster
    let BOX, FAN_TOP, MERGED_TOP, FAN_DOWN_TOP;
    const FULL_H = 202;
    // Geometrie aus der Anzahl der Ebenen (HTML: 7 Streifen + voller Schriftzug). Grundlage ist die
    // ursprüngliche Kurve für 4 Streifen: Oberkanten 53 → 498, Abstände wachsen nach unten,
    // jeder Streifen ist 64–79 % so hoch wie der Abstand zum nächsten (weiße Lücke dazwischen).
    const BASE_UP = [53, 137, 235, 352, 498];
    const curve = (t) => {
      const x = t * (BASE_UP.length - 1);
      const i = Math.min(BASE_UP.length - 2, Math.floor(x));
      return BASE_UP[i] + (BASE_UP[i + 1] - BASE_UP[i]) * (x - i);
    };
    const strips = slices.length - 1;
    const BASE_TOP = slices.map((_, j) => curve(j / strips));
    const FAN_H = BASE_TOP.map((t, j) => (j === strips ? FULL_H
      : (BASE_TOP[j + 1] - t) * (0.64 + 0.15 * (j / Math.max(1, strips - 1)))));
    // nach unten gespiegelt (voller Schriftzug oben, Streifen darunter)
    const BASE_DOWN = BASE_TOP.map((t, j) => 700 - t - FAN_H[j]);
    const layout = () => {
      const mobile = mqEcho.matches;
      // Mobile: Box höher → Ebenen weiter auseinander, der Effekt läuft über eine längere Scrollstrecke
      BOX = mobile ? 1050 : 700;
      if (moments) {
        const w = echo.clientWidth || 1436;
        const fit = (window.innerHeight * (mobile ? 0.72 : 0.8)) * 1436 / w;   // Schwarz oben und unten
        BOX = Math.max(420, Math.min(mobile ? 2600 : 950, fit));   // Mobile: Fächer viel weiter auseinander
      }
      echo.style.setProperty("--stack-box", BOX.toFixed(1));
      const k = (BOX - 202) / (700 - 202);
      FAN_TOP = BASE_TOP.map((t) => t * k);
      MERGED_TOP = (BOX - FULL_H) / 2;
      // Nach dem Wort fächert er nach UNTEN auf: voller Schriftzug oben, die Streifen darunter
      FAN_DOWN_TOP = BASE_DOWN.map((t) => t * k);
    };
    layout();
    const draw = (tops, m, a = 0) => slices.forEach((slice, d) => {
      slice.style.setProperty("--a", a);
      slice.style.setProperty("--y", (tops[d] + (MERGED_TOP - tops[d]) * m).toFixed(2));
      slice.style.setProperty("--h", (FAN_H[d] + (FULL_H - FAN_H[d]) * m).toFixed(2));
    });
    // v: 0 = nach oben aufgefächert · 1 = ein Wort · 2 = nach unten aufgefächert
    const smoothstep = (t) => t * t * (3 - 2 * t);
    // nach unten gespiegelt: die Streifen zeigen den unteren Teil des Schriftzugs
    const render = (v) => (v <= 1 ? draw(FAN_TOP, smoothstep(v)) : draw(FAN_DOWN_TOP, smoothstep(2 - v), 1));

    if (motion) {
      // Zielwert kommt vom Scroll, angezeigt wird ein weich nachgezogener Wert (kein Ruckeln)
      let target = 0, current = 0, raf = 0;
      const tick = () => {
        current += (target - current) * 0.14;
        if (Math.abs(target - current) < 0.0005) current = target;
        render(current);
        raf = current === target ? 0 : requestAnimationFrame(tick);
      };
      onScrollFrame(() => {
        const vh = window.innerHeight;
        const r = echo.getBoundingClientRect();
        // Ablauf beim Runterscrollen: offen → verschmilzt (Mitte des Blocks bei 50 %) →
        // nur kurz ein Wort (Mitte zwischen 50 % und 47 %) → fächert gleich wieder nach UNTEN auf
        if (moments) {
          // über die ganze Section: oben aufgefächert → Wort in der Mitte → unten aufgefächert
          const mr = moments.getBoundingClientRect();
          const p = clamp((vh * 0.6 - mr.top) / (mr.height - vh * 0.4));
          const v = p < 0.45 ? p / 0.45 : p < 0.55 ? 1 : 1 + (p - 0.55) / 0.45;
          return () => {
            target = v;
            if (!raf && target !== current) raf = requestAnimationFrame(tick);
          };
        }
        const c = (r.top + r.height / 2) / vh;          // Mitte des Blocks, 0 = oben, 1 = unten
        const span = 0.3 + r.height / (2 * vh);          // Strecke zum Verschmelzen bzw. Öffnen
        const next = c >= 0.5
          ? clamp((0.5 + span - c) / span)
          : c >= 0.47 ? 1 : 1 + clamp((0.47 - c) / (span * 0.8));   // nur kurz ein Wort, dann gleich wieder auf
        return () => {
          target = next;
          if (!raf && target !== current) raf = requestAnimationFrame(tick);
        };
      });
      render(0);
      window.addEventListener("resize", () => { layout(); render(current); });
    } else {
      render(1);
      window.addEventListener("resize", () => { layout(); render(1); });
    }
  });

  /* ---------- Projektliste: fährt beim Scrollen rein ---------- */

  // Bild = Curtain, Texte = Wort-Fade; hier: Trennlinien + Tags (CSS: .is-in)
  if (body.classList.contains("has-reveal")) {
    const lined = document.querySelectorAll(".project, .case-label");
    const curtains = document.querySelectorAll(".curtain");
    const curtainIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.intersectionRatio < 0.35) return;
        entry.target.classList.add("is-in");
        curtainIO.unobserve(entry.target);
      });
    }, { threshold: [0, 0.35, 0.5] });
    pageReady.then(() => curtains.forEach((el) => curtainIO.observe(el)));

    // Culture-Headline: läuft, sobald der Curtain gefallen ist UND die Headline gut im Bild steht
    var cultureFellAt = 0;
    function syncCultureText() {
      const content = document.querySelector(".culture__content");
      const culture = document.querySelector(".culture");
      if (!content || !culture) return;
      const want = culture.classList.contains("is-in") && content.classList.contains("in-band");
      if (want === content.classList.contains("is-shown")) return;
      content.classList.toggle("is-shown", want);
      const wait = Math.max(0, 0.8 - (performance.now() - cultureFellAt) / 1000);
      showLines(content, want, want ? wait : 0);
    }

    // Culture: bei ca. 30 % im Bild fällt der schwarze Curtain nach unten, danach die Headline; liegt die Section wieder ganz unter dem Fenster, zurücksetzen
    const culture = document.querySelector(".culture");
    if (culture) {
      const cultureIO = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio >= 0.3 && !culture.classList.contains("is-in")) {
          culture.classList.add("is-in");
          cultureFellAt = performance.now();
          syncCultureText();
        } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0 && culture.classList.contains("is-in")) {
          culture.classList.remove("is-in");
          syncCultureText();
        }
      }, { threshold: [0, 0.3] });
      pageReady.then(() => cultureIO.observe(culture));
    }
    const rowIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        rowIO.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    projects.forEach((row) => {
      row.querySelectorAll(".chip").forEach((chip, i) => chip.style.setProperty("--ci", i));
    });
    pageReady.then(() => lined.forEach((row) => rowIO.observe(row)));
  }

  /* ---------- Projektliste: Vorschauvideos rechtzeitig vorladen ---------- */

  // Ohne Vorladen startet das Video erst beim Hover den Download – dann wirkt es, als würde es nicht laden.
  const previewVideos = [...document.querySelectorAll(".project__preview video")];
  if (previewVideos.length && "IntersectionObserver" in window) {
    const previewIO = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const v = e.target.querySelector(".project__preview video");
      if (v && v.preload !== "auto") { v.preload = "auto"; v.load(); }
      previewIO.unobserve(e.target);
    }), { rootMargin: "100% 0px" });
    previewVideos.forEach((v) => previewIO.observe(v.closest(".project") || v.parentElement));
  }

  /* ---------- Projektliste: Hover ---------- */

  // Kein Cursor-Effekt. Eine schwarze Fläche fährt von der Kante herein, über die die Maus kommt, und verlässt die
  // Zeile in Richtung der Maus. Im Bild läuft eine Video-Vorschau des Projekts.
  let previewing = null; // läuft eine Vorschau, pausieren die Hintergrundvideos (nie zwei Videos)
  if (finePointer.matches) {
    document.querySelectorAll(".project__link").forEach((link) => {
      const preview = link.querySelector(".project__preview video");
      const edge = (e) => {
        const r = link.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2 ? "-101%" : "101%";
      };
      // projekte2: das große erste Projekt (Hero) hat keinen Hover – dort läuft das Video immer
      const isHeroRow = () => !!link.closest(".project-list--compact:not(.project-list--grid) .is-featured");
      // Grid-Ansicht: keine schwarze Fläche, nur die Video-Vorschau läuft
      const inGrid = () => !!link.closest(".project-list--grid");
      link.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" || isHeroRow()) return;
        if (!inGrid()) {
          // ohne Transition an die Einstiegskante setzen, dann hereinfahren
          link.style.setProperty("--wipe-t", "0s");
          link.style.setProperty("--from", edge(e));
          void link.offsetWidth;
          link.style.removeProperty("--wipe-t");
          link.classList.add("is-hover");
        }
        if (preview && motion) {
          previewing = preview;
          preview.play().then(() => link.classList.add("is-preview")).catch(() => {});
          requestJobs();
        }
      });
      link.addEventListener("pointerleave", (e) => {
        if (isHeroRow()) return;
        if (!inGrid()) link.style.setProperty("--from", edge(e)); // Grid: keine Fläche, die rausfährt
        link.classList.remove("is-hover", "is-preview");
        if (preview) {
          preview.pause();
          if (previewing === preview) previewing = null;
          requestJobs();
        }
      });
    });
  }

  /* ---------- Stack-Karten: Pagination rechts ---------- */

  // Natürliche Position jeder Karte = Oberkante des Stacks + Höhen und Haltestrecken davor
  // (die sticky Karten selbst melden ihre angeheftete Position, darum wird gerechnet).
  const stackEl = document.querySelector(".stack");
  const dotsNav = document.querySelector(".stack-dots");
  if (stackEl && dotsNav) {
    const cards = [...stackEl.querySelectorAll(".card")];
    const dots = [...dotsNav.querySelectorAll("button")];
    const cardTops = () => {
      let y = stackEl.getBoundingClientRect().top + window.scrollY;
      return cards.map((card) => {
        const top = y;
        y += card.offsetHeight + (parseFloat(getComputedStyle(card).marginBottom) || 0);
        return top;
      });
    };
    let active = -1;
    onScrollFrame(() => {
      const tops = cardTops();
      const vh = window.innerHeight;
      const y = window.scrollY;
      const stackBottom = stackEl.getBoundingClientRect().bottom + y;
      const visible = y > tops[0] - vh * 0.3 && y < stackBottom - vh * 0.7;
      let idx = 0;
      tops.forEach((t, i) => { if (y + vh * 0.5 >= t) idx = i; });
      return () => {
        dotsNav.classList.toggle("is-visible", visible);
        if (idx !== active) {
          active = idx;
          dotsNav.style.setProperty("--active-c", getComputedStyle(cards[idx]).backgroundColor);
          dots.forEach((d, i) => {
            d.classList.toggle("is-active", i === idx);
            if (i === idx) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
          });
        }
      };
    });
    dots.forEach((dot, i) => dot.addEventListener("click", () => {
      const y = cardTops()[i];
      if (lenis) lenis.scrollTo(y, { duration: 1.2, force: true });
      else window.scrollTo({ top: y, behavior: reduceMotion.matches ? "auto" : "smooth" });
    }));
  }

  /* ---------- Idea-Text: auf 3 Zeilen gekürzt, die Punkte öffnen den Rest nach unten ---------- */

  document.querySelectorAll(".case-more").forEach((more) => {
    const text = more.querySelector(".case-more__body");
    const btn = more.querySelector(".case-more__toggle");
    btn?.addEventListener("click", () => {
      // auf: von 3 Zeilen auf die volle Höhe, danach frei; die Punkte verschwinden
      text.style.maxHeight = `${text.scrollHeight}px`;
      text.addEventListener("transitionend", () => { text.style.maxHeight = "none"; }, { once: true });
      more.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      btn.hidden = true;
      setTimeout(requestJobs, 950);
    });
  });

  /* ---------- Projektübersicht: Filterleiste versteckt sich beim Runterscrollen ---------- */

  const stickyBar = document.querySelector(".filters--sticky");
  if (stickyBar) {
    const barStart = stickyBar.getBoundingClientRect().top + window.scrollY; // natürliche Position
    let lastY = window.scrollY;
    let travel = 0; // Strecke in eine Richtung – erst ab einer gewissen Strecke reagieren (ruhiger)
    onScrollFrame(() => {
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      return () => {
        if (y <= barStart + stickyBar.offsetHeight) { stickyBar.classList.remove("is-hidden"); travel = 0; return; }
        if (!dy) return;
        travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
        if (travel > 120) stickyBar.classList.add("is-hidden");          // runter: erst nach 120 px weg
        else if (travel < -40) stickyBar.classList.remove("is-hidden");  // hoch: nach 40 px von oben rein
      };
    });
  }

  /* ---------- Video-Player: Hover-Play-Button + Overlay ([data-player]) ---------- */

  // Hover: runder Play-Button folgt der Maus, Farbe bei jedem Reinfahren zufällig aus der CI
  // (nie zweimal dieselbe). Klick: Overlay mit Video, X und Fortschrittslinie – ohne Animation.
  // Video zu Ende → Overlay schließt sich von selbst.
  const playerTriggers = [...document.querySelectorAll("[data-player]")];
  if (playerTriggers.length) {
    const VP_COLORS = ["--lime", "--green", "--orange-nav", "--lila", "--yellow-nav", "--turquoise", "--pink", "--red"];
    let lastVP = "";
    const pickVP = (el) => {
      const pool = VP_COLORS.filter((c) => c !== lastVP);
      lastVP = pool[Math.floor(Math.random() * pool.length)];
      el.style.setProperty("--vp-c", `var(${lastVP})`);
    };
    const PLAY_SVG = '<svg viewBox="0 0 20 22" aria-hidden="true" focusable="false"><path d="M1.5 1.2c0-.9 1-1.5 1.8-1L19 9.8c.8.5.8 1.7 0 2.2L3.3 21.8c-.8.5-1.8-.1-1.8-1z"/></svg>';
    const makePlayBtn = (label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vplay";
      b.setAttribute("aria-label", label);
      b.innerHTML = `<span class="vplay__disc">${PLAY_SVG}</span>`;
      return b;
    };

    // Overlay einmal pro Seite anlegen
    const player = document.createElement("div");
    player.className = "vplayer";
    player.hidden = true;
    player.setAttribute("role", "dialog");
    player.setAttribute("aria-modal", "true");
    player.setAttribute("aria-label", "Video");
    player.setAttribute("data-lenis-prevent", "");
    player.tabIndex = -1;
    player.innerHTML = `
      <div class="vplayer__stage">
        <video class="vplayer__video" playsinline preload="none"></video>
        <button class="vplayer__close" type="button" aria-label="Video schließen"><svg viewBox="0 0 26 26" aria-hidden="true" focusable="false"><path d="M0 0L26 26M26 0L0 26"/></svg></button>
        <div class="vplayer__bar" role="slider" tabindex="0" aria-label="Videoposition" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="vplayer__track"><span class="vplayer__fill"></span></div>
        </div>
      </div>`;
    document.body.appendChild(player);
    const pVideo = player.querySelector(".vplayer__video");
    const pClose = player.querySelector(".vplayer__close");
    const pBar = player.querySelector(".vplayer__bar");
    const pFill = player.querySelector(".vplayer__fill");
    const pPlay = makePlayBtn("Video abspielen");
    player.querySelector(".vplayer__stage").appendChild(pPlay);
    let lastTrigger = null;

    const setProgress = () => {
      const p = pVideo.duration ? pVideo.currentTime / pVideo.duration : 0;
      pFill.style.setProperty("--p", p.toFixed(4));
      pBar.setAttribute("aria-valuenow", Math.round(p * 100));
    };
    let progressRaf = 0;
    const progressLoop = () => { setProgress(); progressRaf = requestAnimationFrame(progressLoop); };

    // Touch (Handy/Tablet): Video geht direkt ins System-Vollbild – dort lässt es sich quer drehen.
    // iPhone: ohne playsinline startet Safari das Video automatisch im nativen Vollbild-Player.
    // Android & Co.: Fullscreen-API + Versuch, auf Querformat zu sperren.
    const touchUI = () => !finePointer.matches;
    let wentFull = false;
    const enterFull = () => {
      const req = pVideo.requestFullscreen || pVideo.webkitRequestFullscreen;
      if (req) {
        try {
          const p = req.call(pVideo);
          wentFull = true;
          Promise.resolve(p).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
        } catch (err) { /* kein Vollbild möglich: bleibt im Overlay */ }
      }
    };
    const exitFull = () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
        if (pVideo.webkitDisplayingFullscreen) pVideo.webkitExitFullscreen?.();
        screen.orientation?.unlock?.();
      } catch (err) { /* egal */ }
    };

    const openPlayer = (src, trigger) => {
      lastTrigger = trigger;
      const touch = touchUI();
      pVideo.playsInline = !touch;
      if (touch) pVideo.removeAttribute("playsinline"); else pVideo.setAttribute("playsinline", "");
      pVideo.controls = touch;   // im Vollbild braucht es die Systemsteuerung
      player.hidden = false;
      player.classList.remove("is-paused");
      pFill.style.setProperty("--p", "0");
      pVideo.src = src;
      pVideo.muted = false;
      pVideo.currentTime = 0;
      body.classList.add("player-open");
      lenis?.stop();
      wentFull = false;
      if (touch) enterFull();     // muss direkt im Tipp passieren
      pVideo.play().catch(() => { player.classList.add("is-paused"); pickVP(pPlay); });
      player.focus({ preventScroll: true });
    };
    const closePlayer = () => {
      if (player.hidden) return;
      cancelAnimationFrame(progressRaf);
      exitFull();
      wentFull = false;
      pVideo.pause();
      pVideo.controls = false;
      pVideo.playsInline = true;
      pVideo.setAttribute("playsinline", "");
      pVideo.removeAttribute("src");
      pVideo.load();
      player.hidden = true;
      body.classList.remove("player-open");
      lenis?.start();
      lastTrigger?.querySelector(".vplay")?.focus({ preventScroll: true });
    };
    const togglePlay = () => { if (pVideo.paused) pVideo.play().catch(() => {}); else pVideo.pause(); };

    pVideo.addEventListener("play", () => { player.classList.remove("is-paused"); cancelAnimationFrame(progressRaf); progressLoop(); });
    pVideo.addEventListener("pause", () => {
      cancelAnimationFrame(progressRaf);
      setProgress();
      if (pVideo.ended || player.hidden) return;
      pickVP(pPlay);
      player.classList.add("is-paused");
    });
    pVideo.addEventListener("ended", closePlayer);
    // Vollbild verlassen (iPhone „Fertig“ bzw. Zurück/Swipe am Android) → Overlay schließt sich
    pVideo.addEventListener("webkitendfullscreen", closePlayer);
    const onFsChange = () => {
      if (wentFull && !document.fullscreenElement && !document.webkitFullscreenElement) closePlayer();
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    pVideo.addEventListener("click", togglePlay);
    pPlay.addEventListener("click", togglePlay);
    pClose.addEventListener("click", closePlayer);

    // Fortschrittslinie: klicken oder ziehen
    const seekTo = (clientX) => {
      if (!pVideo.duration) return;
      const r = pBar.getBoundingClientRect();
      pVideo.currentTime = clamp((clientX - r.left) / r.width) * pVideo.duration;
      setProgress();
    };
    pBar.addEventListener("pointerdown", (e) => {
      pBar.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
      const move = (ev) => seekTo(ev.clientX);
      const up = () => { pBar.removeEventListener("pointermove", move); pBar.removeEventListener("pointerup", up); pBar.removeEventListener("pointercancel", up); };
      pBar.addEventListener("pointermove", move);
      pBar.addEventListener("pointerup", up);
      pBar.addEventListener("pointercancel", up);
    });

    document.addEventListener("keydown", (e) => {
      if (player.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closePlayer(); return; }
      if (e.key === " " && e.target === pBar) { e.preventDefault(); togglePlay(); return; }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && pVideo.duration) {
        e.preventDefault();
        pVideo.currentTime = clamp(pVideo.currentTime + (e.key === "ArrowRight" ? 5 : -5), 0, pVideo.duration);
        setProgress();
      }
      // Fokus bleibt im Overlay
      if (e.key === "Tab") {
        const items = [pClose, pBar, ...(player.classList.contains("is-paused") ? [pPlay] : [])];
        const i = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
      }
    }, true);
    // Menü öffnen schließt das Video
    toggle.addEventListener("click", closePlayer, true);

    // Auslöser: Hover-Button, folgt der Maus
    playerTriggers.forEach((trigger) => {
      const src = trigger.dataset.player;
      // data-player-touch="off": auf Touch-Geräten kein Button, kein Player (Startseite Hero)
      if (trigger.dataset.playerTouch === "off" && touchUI()) return;
      const btn = makePlayBtn(trigger.dataset.playerLabel || "Video abspielen");
      trigger.appendChild(btn);
      pickVP(btn);

      // Feder: der Button läuft der Maus elastisch hinterher (leichtes Überschwingen) und
      // dehnt sich dabei etwas in Bewegungsrichtung
      const K = 190, D = 15;            // Steifigkeit, Dämpfung (kleiner D = mehr Nachschwingen)
      let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0, raf = 0, last = 0;
      const follow = (now) => {
        const dt = Math.min(0.033, (now - (last || now)) / 1000) || 0.016;
        last = now;
        if (motion) {
          vx += ((tx - x) * K - vx * D) * dt;
          vy += ((ty - y) * K - vy * D) * dt;
          x += vx * dt; y += vy * dt;
        } else { x = tx; y = ty; vx = vy = 0; }
        const speed = Math.hypot(vx, vy);
        const s = Math.min(speed / 4000, 0.16);
        const a = Math.atan2(vy, vx) * 180 / Math.PI;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${a.toFixed(1)}deg) scale(${(1 + s).toFixed(3)}, ${(1 - s * 0.6).toFixed(3)}) rotate(${(-a).toFixed(1)}deg)`;
        const settled = Math.abs(tx - x) + Math.abs(ty - y) < 0.2 && speed < 2;
        if (settled) { raf = 0; last = 0; } else raf = requestAnimationFrame(follow);
      };
      let lastPt = null;
      const setTarget = (e, snap) => {
        lastPt = { clientX: e.clientX, clientY: e.clientY };
        const r = trigger.getBoundingClientRect();
        tx = e.clientX - r.left; ty = e.clientY - r.top;
        if (snap) { x = tx; y = ty; vx = vy = 0; }
        if (!raf) raf = requestAnimationFrame(follow);
      };
      // Aktives Fenster: Bereich mit 10 % Rand rundherum. Nur darin erscheint der Button
      // (poppt am Cursor von 0 auf und folgt mit der Feder); im Rand schrumpft er weg.
      // Gemessen wird die Videofläche OHNE Pixel-Rahmen (lila Spalte rechts, Pixelband unten),
      // davon 10 % Rand rundherum → die mittige Fläche ist das Hover-Fenster.
      const EDGE = 0.1;
      const frameCol = trigger.querySelector(".frame__col");
      const frameBands = [...trigger.querySelectorAll(".frame__band")];
      const zoneRect = () => {
        const r = trigger.getBoundingClientRect();
        let { left, top, right, bottom } = r;
        const c = frameCol?.getBoundingClientRect();
        if (c && c.width) right = Math.min(right, c.left);
        frameBands.forEach((band) => {
          const b = band.getBoundingClientRect();
          if (b.width && b.height) bottom = Math.min(bottom, b.top);
        });
        const mx = (right - left) * EDGE, my = (bottom - top) * EDGE;
        return { left: left + mx, right: right - mx, top: top + my, bottom: bottom - my };
      };
      const inZone = (pt) => {
        const z = zoneRect();
        return pt.clientX > z.left && pt.clientX < z.right && pt.clientY > z.top && pt.clientY < z.bottom;
      };
      const check = (pt) => {
        const on = trigger.classList.contains("is-vp-hover");
        if (inZone(pt)) {
          if (!on) { pickVP(btn); setTarget(pt, true); trigger.classList.add("is-vp-hover"); }
          else setTarget(pt, false);
        } else {
          if (on) trigger.classList.remove("is-vp-hover");
          setTarget(pt, false); // schrumpft weiter am Cursor
        }
      };
      trigger.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") check(e); });
      trigger.addEventListener("pointerleave", () => { trigger.classList.remove("is-vp-hover"); lastPt = null; });
      // Scrollen bei stehender Maus: Fenster und Position neu prüfen
      window.addEventListener("scroll", () => { if (lastPt) check(lastPt); }, { passive: true });
      // Eingabeart über pointerdown merken (Safari meldet beim Tippen im click teils „mouse“)
      let downType = "";
      trigger.addEventListener("pointerdown", (e) => { downType = e.pointerType; });
      trigger.addEventListener("click", (e) => {
        const type = downType; downType = "";
        if (e.target.closest("a, .vplayer")) return;
        // Maus: nur im Fenster (Button sichtbar); Touch/Tastatur: überall
        if (type === "mouse" && !trigger.classList.contains("is-vp-hover")) return;
        openPlayer(src, trigger);
      });
    });
  }

  /* ---------- Leistungsseite: FAQ-Akkordeon ---------- */

  document.querySelectorAll(".faq__q").forEach((q) => q.addEventListener("click", () => {
    const item = q.closest(".faq__item");
    const open = !item.classList.contains("is-open");
    item.classList.toggle("is-open", open);
    q.setAttribute("aria-expanded", String(open));
    setTimeout(requestJobs, 650);
  }));

  /* ---------- Leistungsübersicht: Pills fallen herunter (Physik mit Matter.js) ---------- */

  // Die Pills fallen in unterschiedlichen Größen in den Bereich und bleiben am Boden liegen.
  // Fährt die Maus darüber, bekommen sie einen Stoß in Mausrichtung – organisch, nicht wild.
  const pit = document.querySelector(".pit");
  if (pit && window.Matter && motion) {
    const { Engine, Bodies, Body, Composite } = window.Matter;
    const engine = Engine.create({ gravity: { y: 1.7 } });
    const pills = [...pit.querySelectorAll(".pit__pill")].filter((el) => getComputedStyle(el).display !== "none");
    const SCALES = [1.3, 1.0, 1.15, 0.85, 1.25, 0.95, 1.1, 0.8, 0.9, 1.2, 0.8, 1.05, 1.3, 0.85, 1.0, 1.15, 0.8, 1.2, 0.95, 1.0];   // etwas kleiner für den flacheren Hero
    pills.forEach((el, i) => el.style.setProperty("--s", SCALES[i % SCALES.length]));
    let walls = [];
    const buildWalls = () => {
      Composite.remove(engine.world, walls);
      const w = pit.clientWidth, h = pit.clientHeight, t = 200;
      walls = [
        Bodies.rectangle(w / 2, h + t / 2, w * 3, t, { isStatic: true }),          // Boden
        Bodies.rectangle(-t / 2, h / 2 - 2000, t, h + 4000, { isStatic: true }),  // links
        Bodies.rectangle(w + t / 2, h / 2 - 2000, t, h + 4000, { isStatic: true }), // rechts
      ];
      Composite.add(engine.world, walls);
    };
    let bodies = [];
    let started = false;
    const drop = () => {
      if (started) return;
      started = true;
      pit.classList.add("is-live");
      buildWalls();
      const w = pit.clientWidth;
      bodies = pills.map((el, i) => {
        const bw = el.offsetWidth, bh = el.offsetHeight;
        const x = bw / 2 + Math.random() * Math.max(1, w - bw);
        const body = Bodies.rectangle(x, -bh - i * 50, bw, bh, {
          chamfer: { radius: bh / 2 - 1 }, restitution: 0.25, friction: 0.35, frictionAir: 0.012, density: 0.002,
        });
        Body.setAngle(body, (Math.random() - 0.5) * 0.9);
        body.el = el; body.w = bw; body.h = bh;
        return body;
      });
      Composite.add(engine.world, bodies);
      let last = performance.now();
      const loop = (t) => {
        const dt = Math.min(32, t - last); last = t;
        Engine.update(engine, dt);
        bodies.forEach((b) => {
          b.el.style.transform = `translate(${(b.position.x - b.w / 2).toFixed(1)}px, ${(b.position.y - b.h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`;
        });
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    };
    // Maus „kickt“ die Pills: Stoß in Bewegungsrichtung, begrenzt
    let mx = null, my = null;
    const area = pit.parentElement; // ganzes Intro – die Pills liegen auch über der Headline
    area.addEventListener("pointermove", (e) => {
      const r = pit.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (mx !== null) {
        const vx = Math.max(-18, Math.min(18, (x - mx) * 0.45));
        const vy = Math.max(-18, Math.min(18, (y - my) * 0.45)) - 2;
        bodies.forEach((b) => {
          const { min, max } = b.bounds;
          if (x > min.x - 10 && x < max.x + 10 && y > min.y - 10 && y < max.y + 10) {
            Body.setVelocity(b, { x: b.velocity.x * 0.4 + vx, y: b.velocity.y * 0.4 + vy });
            Body.setAngularVelocity(b, b.angularVelocity + vx * 0.004);
          }
        });
      }
      mx = x; my = y;
    });
    area.addEventListener("pointerleave", () => { mx = my = null; });
    window.addEventListener("resize", () => { if (started) buildWalls(); });
    // Start, sobald der Bereich im Bild ist und der Page-Reveal durch ist
    const pitIO = new IntersectionObserver(([e]) => { if (e.isIntersecting) { pitIO.disconnect(); setTimeout(drop, 0); } }, { threshold: 0.2 });
    pageReady.then(() => pitIO.observe(pit.parentElement));   // startet direkt mit dem Page-Reveal
  }

  /* ---------- Über uns: Team-Marquee (Reihen laufen beim Scrollen gegeneinander) + Moments-Parallax ---------- */

  const marquee = document.querySelector(".marquee");
  if (marquee && motion) {
    const rows = [...marquee.querySelectorAll(".marquee__row")];
    onScrollFrame(() => {
      const r = marquee.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = (vh - r.top) / (vh + r.height);          // 0 = kommt unten rein, 1 = oben raus
      const shifts = rows.map((row) => {
        const track = row.firstElementChild;
        const travel = Math.max(0, track.scrollWidth - row.clientWidth);
        return { track, x: row.dataset.dir === "1" ? -travel * (1 - p) : -travel * p };
      });
      return () => shifts.forEach(({ track, x }) => { track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`; });
    });
  }

  const moments = document.querySelector(".moments");
  if (moments && motion) {
    const pics = [...moments.querySelectorAll(".moment")];
    const mqMoments = window.matchMedia("(max-width: 1023.98px)");
    onScrollFrame(() => {
      const r = moments.getBoundingClientRect();
      const y = window.innerHeight - r.top;               // gescrollte Strecke durch die Section
      return () => pics.forEach((pic) => {
        const speed = mqMoments.matches ? -0.3 : parseFloat(pic.style.getPropertyValue("--speed")) || -0.4;
        pic.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
      });
    });
  }

  /* ---------- Pixel-Icons: aus <use> werden einzelne Pixel, damit sie sich bewegen können ---------- */

  // Die Symbole bestehen nur aus Rechtecken (M x y h w v h H x z) → je Rechteck ein <rect>
  const SVG_NS = "http://www.w3.org/2000/svg";
  document.querySelectorAll("svg use[href^='#px-']").forEach((use) => {
    const svg = use.ownerSVGElement;
    const id = use.getAttribute("href").slice(1);
    const symbol = document.getElementById(id);
    if (!symbol) return;
    svg.setAttribute("viewBox", symbol.getAttribute("viewBox"));
    svg.dataset.px = id.replace("px-", "");
    const d = symbol.querySelector("path").getAttribute("d");
    [...d.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)H[\d.]+z/g)].forEach(([, x, y, w, h]) => {
      const r = document.createElementNS(SVG_NS, "rect");
      Object.entries({ x, y, width: w, height: h }).forEach(([k, v]) => r.setAttribute(k, v));
      r.setAttribute("class", "px__p");
      r.style.setProperty("--x", x);
      r.style.setProperty("--y", y);
      if (id === "px-smiley" && x === "3" && y === "0") r.classList.add("px__p--wink");
      if (id === "px-wave" && y === "1") r.classList.add("px__p--low");
      if (id === "px-heart") {
        // Richtung nach außen (Mitte x = 2, oben = Reihe 0, unten = Reihe 3) für den Pixel-Herzschlag
        r.style.setProperty("--dx", `${Math.sign(+x - 2)}px`);
        r.style.setProperty("--dy", `${+y === 0 ? -1 : +y === 3 ? 1 : 0}px`);
        r.style.setProperty("--n", svg.querySelectorAll(".px__p").length);
      }
      svg.append(r);
    });
    use.remove();
  });

  /* ---------- Hero: Pixellinie bewegt sich langsam und zufällig ---------- */

  // Die Band-Pixel werden ins Hero-SVG kopiert. Immer wieder springt ein zufälliges kleines Pixel
  // um eine Zelle (links/rechts oder in die andere Reihe) – ohne Gleiten, wie Stop-Motion – und
  // springt nach ein paar Sekunden zurück.
  const heroBands = [...document.querySelectorAll(".hero .frame__band, .case-hero .frame__band, .service-hero .frame__band")];
  // Quelle = die Pixel, die das Band selbst anzeigt (Hero-Band oder Culture-Band)
  const bandId = heroBands[0]?.querySelector("use")?.getAttribute("href")?.slice(1) || "band-hero-rects";
  const bandSource = document.getElementById(bandId);
  if (heroBands.length && bandSource) {
    const sets = heroBands.map((svg) => {
      svg.querySelector("use")?.remove();
      return [...bandSource.children].map((rect) => {
        const r = rect.cloneNode();
        r.setAttribute("class", "band__p");
        svg.append(r);
        return r;
      });
    });
    const CELL = bandId === "band-hero-rects" ? 43.03 : 42, ROW = bandId === "band-hero-rects" ? 43.5 : 42;
    const firstRow = Math.min(...[...bandSource.children].map((r) => +r.getAttribute("y")));
    // nur die kleinen Pixel bewegen (die lange Fläche links bleibt stehen)
    const movable = [...bandSource.children]
      .map((r, i) => ({ i, w: +r.getAttribute("width"), y: +r.getAttribute("y") }))
      .filter((r) => r.w < 140);
    const busy = new Set();
    let heroVisible = true;
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(document.querySelector(".hero, .case-hero, .service-hero"));
    const move = (idx, dx, dy) => sets.forEach((set) => { set[idx].style.transform = `translate(${dx}px, ${dy}px)`; });
    const step = () => {
      if (heroVisible && !document.hidden) {
        const free = movable.filter((m) => !busy.has(m.i));
        const m = free[Math.floor(Math.random() * free.length)];
        if (m) {
          busy.add(m.i);
          const vertical = Math.random() < 0.45;
          const dx = vertical ? 0 : (Math.random() < 0.5 ? -CELL : CELL);
          const dy = vertical ? (m.y <= firstRow ? ROW : -ROW) : 0;
          move(m.i, dx, dy);
          setTimeout(() => { move(m.i, 0, 0); setTimeout(() => busy.delete(m.i), 1800); }, 2600 + Math.random() * 2400);
        }
      }
      setTimeout(step, 700 + Math.random() * 900);
    };
    if (motion) pageReady.then(() => setTimeout(step, 1200));
  }

  /* ---------- Footer-Reveal: der Footer steht fest unten, die Seite schiebt sich darüber weg ---------- */

  const footer = document.querySelector(".footer");
  if (footer) {
    // Nur wenn der Footer ganz ins Fenster passt, sonst wäre sein oberer Teil nie zu sehen
    const fitFooter = () => body.classList.toggle("footer-reveal", footer.offsetHeight <= window.innerHeight);
    fitFooter();
    window.addEventListener("resize", fitFooter);
  }

  /* ---------- Hintergrundvideos: nur abspielen, was gerade sichtbar ist ---------- */

  const videos = [...document.querySelectorAll(".bg-video")];
  if (videos.length) {
    // Jedes Video, das gerade sichtbar ist, läuft automatisch; was aus dem Bild ist, pausiert.
    // Im Sticky-Stack zählt nur der Teil, der nicht von der nächsten Karte verdeckt ist.
    // Vorladen der Videos weiter unten erst nach dem Aufdecken – vorher bekommt das, was man
    // sofort sieht, die ganze Bandbreite (Ladebalken).
    let preloadNear = false;
    pageReady.then(() => { preloadNear = true; requestJobs(); });
    onScrollFrame(() => {
      const vh = window.innerHeight;
      const states = videos.map((v) => {
        const r = v.getBoundingClientRect();
        let bottom = Math.min(r.bottom, vh);
        // Im Sticky-Stack schiebt sich die nächste Karte über die aktuelle
        const next = v.closest(".stack > *")?.nextElementSibling;
        if (next) bottom = Math.min(bottom, next.getBoundingClientRect().top);
        return { near: r.top < vh * 2 && r.bottom > -vh, area: Math.max(0, bottom - Math.max(r.top, 0)) * r.width };
      });
      return () => videos.forEach((v, i) => {
        // Nächste Videos schon vorladen, damit beim Reinscrollen kein Poster-Flackern entsteht
        if (v.preload !== "auto" && (states[i].area > 1 || (preloadNear && states[i].near))) { v.preload = "auto"; v.load(); }
        const play = states[i].area > 1 && !previewing && !reduceMotion.matches;
        if (play && v.paused) v.play()?.catch(() => {});
        else if (!play && !v.paused) v.pause();
      });
    });
    reduceMotion.addEventListener("change", requestJobs);
  }

  /* ---------- Bilder-Galerie (Lightbox) ---------- */

  // Klick auf ein Bild → Ebene über der GANZEN Seite (auch über Logo/Navi), angeklicktes Bild bildschirmfüllend.
  // Blättern: linkes/rechtes Viertel klicken, Pfeiltasten oder wischen/ziehen. X bzw. Esc schließt.
  // Wechsel wie bei Loop: Reihe fährt seitlich, das Bild darin läuft mit halbem Tempo (Parallax),
  // Nachbarbilder sind abgedunkelt.
  // Gruppen: Case-Galerie, „Wie wir arbeiten“ (Marquee), „Our Moments“ – und alles mit [data-gallery].
  // Größere Datei fürs Vollbild optional per data-full="…" am <img>.
  {
    const GROUPS = [
      { root: ".case-gallery", item: ".case-media" },
      { root: ".marquee", item: ".marquee__item" },
      { root: ".moments", item: ".moment" },
      { root: "[data-gallery]", item: "figure, [data-gallery-item]" },
    ];
    const groups = [];
    const seenRoots = new Set();
    GROUPS.forEach(({ root, item }) => {
      document.querySelectorAll(root).forEach((el) => {
        if (seenRoots.has(el)) return;
        seenRoots.add(el);
        const figures = [...el.querySelectorAll(item)].filter((f) => f.querySelector("img, video"));
        if (!figures.length) return;
        // Doppelte Bilder (Marquee/Moments wiederholen Fotos) nur einmal in der Galerie
        const slides = [];
        const bySrc = new Map();
        figures.forEach((fig) => {
          const media = fig.querySelector("img, video");
          const isVideo = media.tagName === "VIDEO";
          const src = media.dataset.full || (isVideo ? media.currentSrc || media.getAttribute("src") : media.getAttribute("src"));
          const key = new URL(src, location.href).href;
          if (!bySrc.has(key)) {
            bySrc.set(key, slides.length);
            slides.push({
              src: key, isVideo, alt: media.getAttribute("alt") || media.getAttribute("aria-label") || "",
              w: +media.getAttribute("width") || 0, h: +media.getAttribute("height") || 0, thumb: media,
            });
          }
          fig.dataset.lbIndex = bySrc.get(key);
        });
        groups.push({ figures, slides });
      });
    });

    if (groups.length) {
      const lb = document.createElement("div");
      lb.className = "lb";
      lb.hidden = true;
      lb.setAttribute("role", "dialog");
      lb.setAttribute("aria-modal", "true");
      lb.setAttribute("aria-label", "Bildergalerie");
      lb.setAttribute("data-lenis-prevent", "");
      lb.innerHTML = `
        <div class="lb__inner"><div class="lb__items"></div></div>
        <button class="lb__nav lb__nav--prev" type="button" aria-label="Vorheriges Bild"></button>
        <button class="lb__nav lb__nav--next" type="button" aria-label="Nächstes Bild"></button>
        <span class="lb__logo" aria-hidden="true"><svg viewBox="0 0 50 42" focusable="false"><path d="M5.91073785,27.9768264 C9.98422316,34.030467 17.6124475,37.7911922 25.8188062,37.7911922 C34.020216,37.7911922 41.6461908,34.0340879 45.7210258,27.9858786 L49.1839832,30.3475905 C44.3416017,37.5350157 35.3888422,42 25.8188062,42 C16.2433713,42 7.28746251,37.5304897 2.44643071,30.3358227 L5.91073785,27.9768264 Z M49.875,0 L49.875,3.84898389 L36.5428164,3.84898389 L36.5428164,7.70113605 L49.5641122,7.70113605 L49.5641122,11.5501199 L36.5428164,11.5501199 L36.5428164,19.2870121 L32.7055339,19.2870121 L32.7055339,0 L49.875,0 Z M4.35377924,0.0144382157 L11.0227954,14.7540913 L17.7044091,0.0144382157 L22.0581884,0.0144382157 L13.3281344,19.2724833 L8.7170066,19.2724833 L0,0.0144382157 L4.35377924,0.0144382157 Z" /></svg></span>
        <p class="lb__pages" aria-live="polite"><span class="lb__cur">1</span><span class="lb__sep">/</span><span class="lb__total">1</span></p>
        <button class="lb__close" type="button" aria-label="Galerie schließen"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M1 1L23 23M23 1L1 23" /></svg></button>`;
      document.body.appendChild(lb);
      const track = lb.querySelector(".lb__items");
      const curEl = lb.querySelector(".lb__cur");
      const totalEl = lb.querySelector(".lb__total");
      const btnPrev = lb.querySelector(".lb__nav--prev");
      const btnNext = lb.querySelector(".lb__nav--next");
      const btnClose = lb.querySelector(".lb__close");

      let group = null;
      let items = [];
      let index = 0;
      let isOpen = false;
      let lastTrigger = null;

      // Bild deutlich anders proportioniert als der Screen (Hochformat-Foto am Desktop, Querformat am Handy):
      // ganz zeigen statt stark beschneiden. Sonst bildschirmfüllend wie bei Loop.
      const fitItem = (el, w, h) => {
        if (!w || !h) return;
        const ratio = (w / h) / (window.innerWidth / window.innerHeight);
        el.classList.toggle("is-contain", ratio > 1.4 || ratio < 1 / 1.4);
      };

      const build = (g) => {
        track.innerHTML = "";
        items = g.slides.map((s) => {
          const it = document.createElement("div");
          it.className = "lb__item";
          const media = document.createElement("div");
          media.className = "lb__media";
          const shade = document.createElement("span");
          shade.className = "lb__shade";
          it.append(media, shade);
          track.appendChild(it);
          const w = s.w || s.thumb.naturalWidth || s.thumb.videoWidth;
          const h = s.h || s.thumb.naturalHeight || s.thumb.videoHeight;
          fitItem(it, w, h);
          return { el: it, media, slide: s, loaded: false };
        });
        track.style.width = `${items.length * 100}%`;
      };

      // Nur aktuelles Bild und die Nachbarn laden
      const load = (i) => {
        const it = items[i];
        if (!it || it.loaded) return;
        it.loaded = true;
        const s = it.slide;
        let m;
        if (s.isVideo) {
          m = document.createElement("video");
          m.muted = true; m.loop = true; m.playsInline = true;
          m.setAttribute("playsinline", ""); m.preload = "auto";
          m.addEventListener("loadedmetadata", () => fitItem(it.el, m.videoWidth, m.videoHeight), { once: true });
        } else {
          m = document.createElement("img");
          m.decoding = "async";
          m.alt = s.alt;
          m.addEventListener("load", () => fitItem(it.el, m.naturalWidth, m.naturalHeight), { once: true });
        }
        m.draggable = false;
        m.src = s.src;
        it.media.appendChild(m);
      };

      const setTrack = (dx = 0) => {
        track.style.transform = `translate3d(calc(${(-index * 100) / items.length}% + ${dx}px), 0, 0)`;
      };

      const render = () => {
        items.forEach((it, i) => {
          it.el.classList.toggle("is-active", i === index);
          it.el.classList.toggle("is-prev", i === index - 1);
          it.el.classList.toggle("is-next", i === index + 1);
          it.el.setAttribute("aria-hidden", i === index ? "false" : "true");
          it.media.style.transform = "";
          it.el.querySelector(".lb__shade").style.opacity = "";
        });
        setTrack();
        [index - 1, index, index + 1].forEach(load);
        items.forEach((it, i) => {
          const v = it.media.querySelector("video");
          if (!v) return;
          if (i === index) v.play()?.catch(() => {}); else v.pause();
        });
        curEl.textContent = index + 1;
        totalEl.textContent = items.length;
        lb.classList.toggle("is-first", index === 0);
        lb.classList.toggle("is-last", index === items.length - 1);
        lb.classList.toggle("is-single", items.length < 2);
      };

      const go = (i) => {
        const next = clamp(i, 0, items.length - 1);
        if (next === index) { render(); return; }
        index = next;
        render();
      };

      const open = (g, i, trigger) => {
        if (group !== g) { group = g; build(g); }
        index = i;
        lastTrigger = trigger;
        // Öffnen ohne Übergang: Bild steht sofort bildschirmfüllend da
        lb.classList.add("no-anim");
        render();
        lb.hidden = false;
        lb.classList.add("is-shown");
        lb.offsetWidth;                       // Endzustand übernehmen, erst danach wieder Übergänge fürs Blättern
        lb.classList.remove("no-anim");
        isOpen = true;
        body.classList.add("lb-open");
        lenis?.stop();
        btnClose.focus({ preventScroll: true });
      };

      const close = () => {
        if (!isOpen) return;
        isOpen = false;
        lb.classList.remove("is-shown");
        items.forEach((it) => it.media.querySelector("video")?.pause());
        body.classList.remove("lb-open");
        lenis?.start();
        lb.hidden = true;                     // Schließen ohne Übergang
        lastTrigger?.focus({ preventScroll: true });
      };

      // Auslöser: jedes Bild wird zum Button
      groups.forEach((g) => {
        g.figures.forEach((fig) => {
          fig.classList.add("lb-trigger");
          fig.tabIndex = 0;
          fig.setAttribute("role", "button");
          fig.setAttribute("aria-label", `Bild ${+fig.dataset.lbIndex + 1} von ${g.slides.length} vergrößern`);
          fig.addEventListener("click", (e) => {
            if (e.defaultPrevented || e.target.closest("a, button:not(.lb-trigger)")) return;
            open(g, +fig.dataset.lbIndex, fig);
          });
          fig.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(g, +fig.dataset.lbIndex, fig); }
          });
        });
        // Marquee war nur Deko (aria-hidden) – jetzt bedienbar
        g.figures[0].closest("[aria-hidden='true']")?.removeAttribute("aria-hidden");
      });

      btnPrev.addEventListener("click", () => go(index - 1));
      btnNext.addEventListener("click", () => go(index + 1));
      btnClose.addEventListener("click", close);

      document.addEventListener("keydown", (e) => {
        if (!isOpen) return;
        if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
        if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); return; }
        if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); return; }
        if (e.key === "Tab") {
          const f = [btnClose, ...(index > 0 ? [btnPrev] : []), ...(index < items.length - 1 ? [btnNext] : [])];
          const k = f.indexOf(document.activeElement);
          e.preventDefault();
          f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
          return;
        }
        // Seite dahinter bleibt stehen
        if ([" ", "PageDown", "PageUp", "Home", "End", "ArrowUp", "ArrowDown"].includes(e.key) && e.target.tagName !== "BUTTON") e.preventDefault();
      }, true);
      lb.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
      window.addEventListener("resize", () => {
        if (!items.length) return;
        items.forEach((it) => {
          const m = it.media.firstElementChild;
          const w = m?.naturalWidth || m?.videoWidth || it.slide.w || it.slide.thumb.naturalWidth;
          const h = m?.naturalHeight || m?.videoHeight || it.slide.h || it.slide.thumb.naturalHeight;
          fitItem(it.el, w, h);
        });
      });

      // Ziehen / Wischen: Reihe folgt dem Finger, Bilder mit halbem Tempo (wie im Stand)
      let drag = null;
      let suppressClick = false;
      lb.addEventListener("pointerdown", (e) => {
        if (!isOpen || items.length < 2 || e.button !== 0 || e.target.closest(".lb__close")) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, t: performance.now(), on: false };
      });
      lb.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.on) {
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
          drag.on = true;
          lb.setPointerCapture(e.pointerId);
          lb.classList.add("is-dragging");
        }
        const W = window.innerWidth;
        // Am Anfang/Ende gebremst
        const edge = (dx > 0 && index === 0) || (dx < 0 && index === items.length - 1);
        drag.dx = edge ? dx * 0.25 : dx;
        const p = clamp(Math.abs(drag.dx) / W);
        setTrack(drag.dx);
        const act = items[index];
        act.media.style.transform = `translate3d(${(-drag.dx * 0.5).toFixed(1)}px, 0, 0)`;
        act.el.querySelector(".lb__shade").style.opacity = (0.8 * p).toFixed(3);
        const nb = drag.dx < 0 ? items[index + 1] : items[index - 1];
        const other = drag.dx < 0 ? items[index - 1] : items[index + 1];
        if (nb) {
          const base = drag.dx < 0 ? -0.5 * W : 0.5 * W;
          nb.media.style.transform = `translate3d(${(base - drag.dx * 0.5).toFixed(1)}px, 0, 0)`;
          nb.el.querySelector(".lb__shade").style.opacity = (0.8 * (1 - p)).toFixed(3);
        }
        if (other) other.media.style.transform = "";
      });
      const endDrag = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag;
        drag = null;
        if (!d.on) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        lb.classList.remove("is-dragging");
        const v = d.dx / Math.max(1, performance.now() - d.t);   // px/ms
        const W = window.innerWidth;
        if (d.dx < -W * 0.15 || v < -0.5) go(index + 1);
        else if (d.dx > W * 0.15 || v > 0.5) go(index - 1);
        else render();
      };
      lb.addEventListener("pointerup", endDrag);
      lb.addEventListener("pointercancel", endDrag);
      lb.addEventListener("click", (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
      lb.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    }
  }


})();
