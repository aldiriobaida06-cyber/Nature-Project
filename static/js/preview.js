// Lock + Home screen preview. ES module, loaded on the first tap.
const S = {
  en: ['Lock screen', 'Home screen', 'Close', 'Screen preview', 'Approximate preview. Your phone may place the clock and icons differently.', 'The image could not be loaded.'],
  de: ['Sperrbildschirm', 'Home-Bildschirm', 'Schließen', 'Bildschirmvorschau', 'Ungefähre Vorschau. Dein Handy kann Uhr und Symbole anders anordnen.', 'Das Bild konnte nicht geladen werden.'],
  es: ['Pantalla de bloqueo', 'Pantalla de inicio', 'Cerrar', 'Vista previa de pantalla', 'Vista previa aproximada. Tu móvil puede colocar el reloj y los iconos de otra forma.', 'No se ha podido cargar la imagen.'],
  fr: ['Écran verrouillé', 'Écran d’accueil', 'Fermer', 'Aperçu à l’écran', 'Aperçu approximatif. Votre téléphone peut placer l’horloge et les icônes autrement.', 'Impossible de charger l’image.'],
  nl: ['Toegangsscherm', 'Beginscherm', 'Sluiten', 'Schermvoorbeeld', 'Voorbeeld bij benadering. Je telefoon kan de klok en pictogrammen anders plaatsen.', 'De afbeelding kon niet worden geladen.'],
  ar: ['شاشة القفل', 'الشاشة الرئيسية', 'إغلاق', 'معاينة الشاشة', 'معاينة تقريبية. قد يعرض هاتفك الساعة والأيقونات بشكل مختلف.', 'تعذّر تحميل الصورة.']
};

let cssReady;
function loadCss() {
  cssReady ||= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/static/preview.css?v1';
    link.onload = resolve;
    link.onerror = () => { cssReady = null; link.remove(); reject(new Error('preview.css failed')); };
    document.head.append(link);
  });
  return cssReady;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

// size = the same {w, h} that "Download for my screen" uses, so the crop matches.
export async function openPreview({ src, cors, lang, size }) {
  await loadCss();
  if (document.querySelector('.pv')) return;
  const [lock, home, close, title, note, failed] = S[lang] || S.en;

  const dlg = el('dialog', 'pv');
  dlg.setAttribute('aria-label', title);

  const bar = el('div', 'pv-bar');
  const tabs = [lock, home].map(name => {
    const b = el('button', 'pv-tab', name);
    b.type = 'button';
    return b;
  });
  const x = el('button', 'pv-close', '×');
  x.type = 'button';
  x.setAttribute('aria-label', close);
  bar.append(...tabs, x);

  const stage = el('div', 'pv-stage');
  const phone = el('div', 'pv-phone');
  phone.style.setProperty('--pv-r', (size.w / size.h).toFixed(4));

  const img = el('img', 'pv-img');
  img.alt = '';
  if (cors) img.crossOrigin = 'anonymous';
  const status = el('p', 'pv-note', note);
  status.setAttribute('role', 'status');
  img.onerror = () => { status.textContent = failed; };
  img.src = src;

  const lockUi = el('div', 'pv-lock');
  const date = el('p', 'pv-date');
  const clock = el('p', 'pv-clock');
  lockUi.append(date, clock);

  const homeUi = el('div', 'pv-home');
  const grid = el('div', 'pv-grid');
  const dock = el('div', 'pv-dock');
  for (let i = 0; i < 16; i++) grid.append(el('i'));
  for (let i = 0; i < 4; i++) dock.append(el('i'));
  homeUi.append(grid, dock);
  lockUi.setAttribute('aria-hidden', 'true');
  homeUi.setAttribute('aria-hidden', 'true');

  phone.append(img, lockUi, homeUi);
  stage.append(phone);
  dlg.append(bar, stage, status);

  function select(isHome) {
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === Number(isHome))));
    phone.classList.toggle('is-home', isHome);
    lockUi.hidden = isHome;
    homeUi.hidden = !isHome;
  }
  tabs[0].addEventListener('click', () => select(false));
  tabs[1].addEventListener('click', () => select(true));

  function tick() {
    const now = new Date();
    date.textContent = new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    clock.textContent = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' })
      .formatToParts(now).filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
  }

  // Same blur and zoom as the exported Home image (14 CSS px on the real screen), scaled to the frame.
  const screenW = size.w <= size.h ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  const zoom = Math.max(1.05, 1 + Math.min(0.15, 28 / screenW));
  phone.style.setProperty('--pv-zoom', zoom.toFixed(3));
  const scale = () => phone.style.setProperty('--pv-blur', (14 * phone.clientWidth / screenW).toFixed(2) + 'px');

  const timer = setInterval(tick, 15000);
  const shut = () => dlg.close();
  x.addEventListener('click', shut);
  // Keep Escape and arrow keys away from the viewer behind the dialog.
  dlg.addEventListener('keydown', e => e.stopPropagation());
  window.addEventListener('popstate', shut);
  window.addEventListener('resize', scale);
  dlg.addEventListener('close', () => {
    clearInterval(timer);
    window.removeEventListener('popstate', shut);
    window.removeEventListener('resize', scale);
    dlg.remove();
  });

  document.body.append(dlg);
  tick();
  select(false);
  dlg.showModal();
  scale();
}