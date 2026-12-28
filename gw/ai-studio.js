// Lazy module (first click only). Texts use data-i18n, so script.js re-translates them on language change.
let dlg, last;
const CHIPS = {
    forest: 'misty pine forest, soft morning light through fog',
    mountains: 'minimalist layered mountain silhouettes, pastel dawn sky',
    ocean: 'calm ocean at dusk, gentle waves, wide open sky',
    amoled: 'a single fern leaf on a pure black background, deep shadows, AMOLED'
};

const loadCss = () => new Promise(done => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/static/css/ai-studio.css?v1';
    link.onload = link.onerror = done;
    document.head.append(link);
});

let building;
export async function openStudio() {
    await (building ||= build());
    if (!dlg.open) {
        document.documentElement.classList.add('info-lock');
        dlg.showModal();
    }
}

async function build() {
    await loadCss();
    const portrait = innerHeight >= innerWidth;
    const pill = (attr, key, on) =>
        `<button type="button" class="ai-pill" ${attr} ${on === undefined ? '' : `aria-pressed="${on}"`} data-i18n="${key}"></button>`;
    dlg = document.createElement('dialog');
    dlg.className = 'info-dialog ai-dialog';
    dlg.setAttribute('aria-labelledby', 'aiTitle');
    // Static markup only: no user data goes through innerHTML.
    dlg.innerHTML = `<div class="info-shell">
      <div class="info-head"><h2 id="aiTitle" data-i18n="ai_title"></h2>
        <button type="button" class="info-close" data-info-close data-i18n-attr="aria-label:info_close">✕</button></div>
      <div class="info-body">
        <label for="aiPrompt" data-i18n="ai_label"></label>
        <textarea id="aiPrompt" rows="2" maxlength="200" dir="auto" data-i18n-attr="placeholder:ai_ph"></textarea>
        <div class="ai-row">${Object.keys(CHIPS).map(k => pill(`data-chip="${k}"`, `ai_${k}`)).join('')}</div>
        <div class="ai-row" role="group" data-i18n-attr="aria-label:orient_aria">
          ${pill('data-o="portrait"', 'orient_portrait', portrait)}${pill('data-o="landscape"', 'orient_landscape', !portrait)}</div>
        <button type="button" class="ai-pill ai-go" data-i18n="ai_go"></button>
        <p role="status"></p>
        <div class="ai-skeleton" hidden></div>
        <button type="button" class="ai-pill ai-reopen" data-i18n="ai_open" hidden></button>
      </div></div>`;
    document.body.append(dlg);
    applyI18n(dlg);

    const q = s => dlg.querySelector(s);
    const input = q('textarea'), go = q('.ai-go'), status = q('[role=status]'),
          skeleton = q('.ai-skeleton'), reopen = q('.ai-reopen');
    const say = (key, vars) => {
        status.dataset.i18n = key;
        if (vars) status.dataset.i18nVars = JSON.stringify(vars);
        else delete status.dataset.i18nVars;
        status.textContent = t(key, vars);
    };
    const preview = () => { dlg.close(); window.GW_openWallpaper(last); };

    dlg.addEventListener('close', () => {
        if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('info-lock');
    });
    dlg.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b?.dataset.chip) input.value = CHIPS[b.dataset.chip];
        else if (b?.dataset.o) dlg.querySelectorAll('[data-o]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    });
    reopen.addEventListener('click', preview);
    go.addEventListener('click', async () => {
        const prompt = input.value.trim();
        if (prompt.length < 3) { say('ai_short'); input.focus(); return; }
        const orientation = q('[data-o][aria-pressed=true]').dataset.o;
        go.disabled = true;
        reopen.hidden = true;
        skeleton.className = `ai-skeleton is-${orientation}`;
        skeleton.hidden = false;
        say('ai_busy');
        try {
            const res = await fetch('/api/generate-wallpaper', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, orientation })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail);
            last = {
                imageUrl: data.url, thumbUrl: data.url, downloadUrl: data.url,
                title: prompt, subtitle: t('ai_by'),
                width: data.width, height: data.height, ai: true
            };
            say('ai_left', { n: data.remaining });
            reopen.hidden = false;
            if (dlg.open) preview();                    // closed while waiting: don't pop up uninvited
        } catch (error) {
            say({ ip_limit: 'ai_limit', global_limit: 'ai_full' }[error.message] || 'ai_error');
        } finally {
            go.disabled = false;
            skeleton.hidden = true;
        }
    });
}
