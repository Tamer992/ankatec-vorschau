document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const kopf = document.querySelector('[data-kopf]');
  const wache = document.querySelector('[data-wache]');

  // Kopf wird fest, sobald der Startbereich unter ihm verschwindet
  if (!wache) kopf.classList.add('ist-fest');
  else new IntersectionObserver(([e]) => {
    kopf.classList.toggle('ist-fest', !e.isIntersecting);
    if (e.isIntersecting) document.querySelectorAll('.nav__link[aria-current]').forEach((a) => a.removeAttribute('aria-current'));
  }, {
    rootMargin: `-${kopf.offsetHeight}px 0px 0px 0px`
  }).observe(wache);

  // Aufklappmenü Leistungen
  const megaKnopf = document.querySelector('[data-mega-knopf]');
  const mega = document.querySelector('[data-mega]');
  let megaZu;
  const megaSetzen = (offen) => {
    clearTimeout(megaZu);
    megaKnopf.setAttribute('aria-expanded', String(offen));
    mega.hidden = !offen;
    kopf.classList.toggle('ist-offen', offen);
  };
  // Klick führt zur Übersicht; mit der Pfeiltaste öffnet sich das Menü für die Tastatur
  megaKnopf.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    megaSetzen(true);
    mega.querySelector('a').focus();
  });
  mega.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !mega.contains(e.relatedTarget) && e.relatedTarget !== megaKnopf) megaSetzen(false);
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    [megaKnopf, mega].forEach((el) => {
      el.addEventListener('mouseenter', () => megaSetzen(true));
      el.addEventListener('mouseleave', () => { megaZu = setTimeout(() => megaSetzen(false), 180); });
    });
  }
  mega.addEventListener('click', (e) => { if (e.target.closest('a')) megaSetzen(false); });

  // Handy-Menü: Sprung erst nach dem Schließen, damit das Ziel nicht unter dem Menü liegt
  const menueKnopf = document.querySelector('[data-menue-knopf]');
  const menue = document.querySelector('[data-menue]');
  const menueSetzen = (offen) => {
    menueKnopf.setAttribute('aria-expanded', String(offen));
    menue.hidden = !offen;
    kopf.classList.toggle('ist-offen', offen);
    document.body.style.overflow = offen ? 'hidden' : '';
  };
  menueKnopf.addEventListener('click', () => menueSetzen(menue.hidden));
  menue.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    menueSetzen(false);
    requestAnimationFrame(() => document.querySelector(a.getAttribute('href'))?.scrollIntoView());
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!mega.hidden) { megaSetzen(false); megaKnopf.focus(); }
    if (!menue.hidden) { menueSetzen(false); menueKnopf.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (!mega.hidden && !e.target.closest('[data-mega], [data-mega-knopf]')) megaSetzen(false);
  });

  // Einblenden beim Scrollen
  const einblenden = new IntersectionObserver((eintraege) => {
    eintraege.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('ist-da');
      einblenden.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.zeigen, [data-ablauf]').forEach((el) => einblenden.observe(el));

  // Bodenaufbau: die gelesene Schicht wird markiert und hebt sich an
  const schnitt = document.querySelector('.schnitt');
  const buehne = document.querySelector('[data-schnitt]');
  if (schnitt) {
  const markieren = (name) => {
    document.querySelectorAll('[data-lage]').forEach((l) => l.classList.toggle('ist-aktiv', l.dataset.lage === name));
    document.querySelectorAll('[data-legende]').forEach((l) => l.classList.toggle('ist-aktiv', l.dataset.legende === name));
    document.dispatchEvent(new CustomEvent('schicht', { detail: name }));
  };
  markieren('vorbereiten');
  // 3D-Schnitt erst nachladen, wenn der Abschnitt naht: Three.js ist groß und wird oben nicht gebraucht
  new IntersectionObserver(([e], beob) => {
    if (!e.isIntersecting) return;
    beob.disconnect();
    const s = document.createElement('script');
    s.src = schnitt.dataset.dreid;
    document.head.append(s);
  }, { rootMargin: '900px 0px' }).observe(schnitt);
  document.querySelectorAll('[data-schicht]').forEach((s) => {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) markieren(s.dataset.schicht); }, { rootMargin: '-45% 0px -45% 0px' }).observe(s);
  });

  }
  const ablauf = document.querySelector('[data-ablauf]');
  const schritte = ablauf ? [...ablauf.children] : [];
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (schnitt && ablauf && window.gsap && window.ScrollTrigger && !ruhig) {
    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('js-gsap');
    einblenden.unobserve(ablauf);

    // Schichten fächern sich im Takt des Scrollens auf: der Aufbau erklärt sich beim Lesen
    const offen = getComputedStyle(buehne).getPropertyValue('--offen').trim() || '104px';
    gsap.fromTo(buehne, { '--abstand': '0px', '--dreh': '-48deg' }, {
      '--abstand': offen, '--dreh': '-38deg', ease: 'none',
      scrollTrigger: { trigger: '.aufbau__raster', start: 'top 85%', end: 'top 15%', scrub: 0.6 }
    });

    // Ablauf: Linie folgt dem Scrollen, erreichte Schritte füllen sich
    gsap.fromTo(ablauf, { '--linie': 0 }, {
      '--linie': 1, ease: 'none',
      scrollTrigger: {
        trigger: ablauf, start: 'top 72%', end: 'bottom 60%', scrub: 0.4,
        onUpdate: (st) => schritte.forEach((li, i) => li.classList.toggle('ist-erreicht', st.progress >= i / schritte.length + 0.01))
      }
    });
  } else if (schnitt) {
    new IntersectionObserver(([e]) => schnitt.classList.toggle('ist-offen', e.isIntersecting), { threshold: 0.35 }).observe(schnitt);
    schritte.forEach((li) => li.classList.add('ist-erreicht'));
  }

  // Folge Industrieboden: der gelesene Schritt zeigt sein Bild
  document.querySelectorAll('[data-schritt]').forEach((li) => {
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      document.querySelectorAll('[data-schritt]').forEach((x) => x.classList.toggle('ist-aktiv', x === li));
      document.querySelectorAll('[data-bild]').forEach((f) => f.classList.toggle('ist-aktiv', f.dataset.bild === li.dataset.schritt));
    }, { rootMargin: '-45% 0px -45% 0px' }).observe(li);
  });
  // Galerie: Pfeile blättern um ein Foto
  const band = document.querySelector('[data-galerie]');
  if (band) [['[data-galerie-vor]', 1], ['[data-galerie-zurueck]', -1]].forEach(([sel, r]) => {
    document.querySelector(sel)?.addEventListener('click', () => band.scrollBy({ left: r * band.firstElementChild.offsetWidth, behavior: ruhig ? 'auto' : 'smooth' }));
  });
  // Menüpunkt des sichtbaren Abschnitts markieren
  const navLinks = [...document.querySelectorAll('.nav__link[href^="#"]')];
  navLinks.forEach((a) => {
    const ziel = document.querySelector(a.getAttribute('href'));
    if (ziel) new IntersectionObserver((eintraege) => {
      eintraege.forEach((e) => {
        if (e.isIntersecting) navLinks.forEach((b) => b.setAttribute('aria-current', String(b === a)));
      });
    }, { rootMargin: '-40% 0px -55% 0px' }).observe(ziel);
  });

  // Formular: Prüfung beim Absenden, Fehler unter dem Feld
  const formular = document.querySelector('[data-formular]');
  const regeln = [
    ['f-name', (v) => v.trim().length > 1],
    ['f-tel', (v) => v.replace(/\D/g, '').length >= 6],
    ['f-mail', (v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)]
  ];
  if (formular) formular.addEventListener('submit', (e) => {
    e.preventDefault();
    let erstesFalsches = null;
    regeln.forEach(([id, ok]) => {
      const feld = document.getElementById(id);
      const fehler = document.getElementById(id + '-fehler');
      const gut = ok(feld.value);
      feld.setAttribute('aria-invalid', String(!gut));
      if (gut) feld.removeAttribute('aria-describedby'); else feld.setAttribute('aria-describedby', fehler.id);
      fehler.hidden = gut;
      if (!gut && !erstesFalsches) erstesFalsches = feld;
    });
    if (erstesFalsches) { erstesFalsches.focus(); return; }
    formular.querySelector('[data-erfolg]').hidden = false;
  });
  // Kontaktleiste am Handy: erst nach dem Seitenkopf, weg bei Formular und Fuß
  const schnell = document.querySelector('[data-schnell]');
  if (schnell) {
    const kopfBereich = wache || document.querySelector('main > section');
    const stoerer = [document.getElementById('anfrage'), document.querySelector('.fuss__raster')].filter(Boolean);
    const sichtbar = new Map();
    const pruefen = () => {
      const oben = sichtbar.get(kopfBereich) !== false;
      schnell.classList.toggle('ist-da', !oben && !stoerer.some((el) => sichtbar.get(el)));
    };
    const io = new IntersectionObserver((eintraege) => {
      eintraege.forEach((e) => sichtbar.set(e.target, e.isIntersecting));
      pruefen();
    });
    [kopfBereich, ...stoerer].filter(Boolean).forEach((el) => io.observe(el));
  }
});
