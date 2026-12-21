// Mode borne : ?borne=1 (bornes tactiles en libre accès).
// - retour à l'accueil après IDLE sans contact (sauf pendant une lecture guidée) ;
// - aucun lien ne sort vers le navigateur : la source s'affiche sur place ;
// - aucune reprise de session (voir KIOSK dans pilot.js) ;
// - ni zoom au pincement, ni menu contextuel, ni sélection de texte.
(() => {
  if (!KIOSK) return;
  document.body.classList.add('borne');

  const IDLE = 90000;
  let last = Date.now();
  const touch = () => (last = Date.now());
  ['pointerdown', 'keydown', 'wheel'].forEach((type) =>
    addEventListener(type, touch, { capture: true, passive: true }),
  );

  setInterval(() => {
    if (Date.now() - last < IDLE) return;
    if (running && guide && !paused) return; // lecture guidée en cours : on la laisse finir
    last = Date.now();
    if (panel.open) panel.close();
    if (dlg.open) dlg.close();
    if (running) back();
    if (!audio.paused) {
      audio.pause();
      soundState();
    }
    scrollTo(0, 0);
  }, 5000);

  let timer;
  function showSource(a) {
    const host = a.hostname.replace(/^www\./, '');
    const label = a.textContent.replace(/\s*↗\s*$/, '').trim();
    const host_el = dlg.open ? dlg : panel.open ? panel : document.body;
    let note = document.getElementById('sourceNote');
    if (!note) {
      note = document.createElement('div');
      note.id = 'sourceNote';
      note.setAttribute('role', 'status');
    }
    host_el.append(note);
    note.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = 'Source';
    const t = document.createElement('span');
    t.textContent = label;
    const h = document.createElement('small');
    h.textContent = host;
    note.append(b, t, h);
    note.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (note.hidden = true), 9000);
  }

  document.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      e.preventDefault();
      showSource(a);
    },
    true,
  );

  addEventListener('contextmenu', (e) => e.preventDefault());
  ['gesturestart', 'gesturechange'].forEach((type) =>
    addEventListener(type, (e) => e.preventDefault()),
  );
})();
