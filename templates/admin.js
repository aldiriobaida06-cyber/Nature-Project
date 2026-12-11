'use strict';

const $ = s => document.querySelector(s);
const tokenInput = $('#token');
const statusEl = $('#status');
const uploadTools = $('#uploadTools');
const purgeBtn = $('#purgePending');
const TOKEN_KEY = 'gwAdminToken';
let pendingCount = 0;

try { tokenInput.value = sessionStorage.getItem(TOKEN_KEY) || ''; } catch { /* storage unavailable */ }

function setStatus(text, isError = false) {
    statusEl.textContent = text;
    statusEl.className = isError ? 'error' : '';
}

// Only http(s) / same-site relative URLs may ever reach a src or href attribute.
function safeUrl(u) {
    try { return /^https?:$/.test(new URL(u, location.href).protocol) ? u : ''; } catch { return ''; }
}

function formatDate(value) {
    if (!value) return '';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

async function api(path, options = {}) {
    const res = await fetch(path, { ...options, headers: { 'X-Admin-Token': tokenInput.value.trim() } });
    if (!res.ok) {
        if (res.status === 401) {
            try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
            tokenInput.value = '';
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(typeof err.detail === 'string' ? err.detail : `Error ${res.status}`);
    }
    return res.json();
}

// The handler may return a promise: the button stays disabled until it settles (stops double-click Delete).
function makeButton(label, cls, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (cls) b.className = cls;
    b.addEventListener('click', async () => {
        b.disabled = true;
        try { await handler(); } finally { b.disabled = false; }
    });
    return b;
}

async function act(fn) {
    try { await fn(); await loadAll(); }
    catch (e) { setStatus(e.message, true); }
}

function renderUploads(list) {
    const box = $('#uploads');
    box.replaceChildren();

    pendingCount = list.filter(w => !w.approved).length;
    uploadTools.hidden = pendingCount === 0;
    purgeBtn.textContent = `Delete all pending (${pendingCount})`;

    if (!list.length) { box.textContent = 'No uploads.'; return; }

    list.forEach(w => {
        const item = document.createElement('div');
        item.className = 'item';

        const img = document.createElement('img');
        img.src = safeUrl(w.thumb_url || w.image_url);
        img.alt = '';
        img.loading = 'lazy';

        const meta = document.createElement('div');
        meta.className = 'meta';
        const title = document.createElement('strong');
        title.textContent = w.title;
        const badge = document.createElement('span');
        badge.className = 'badge ' + (w.approved ? 'live' : 'pending');
        badge.textContent = w.approved ? 'LIVE' : 'PENDING';
        const desc = document.createElement('small');
        desc.textContent = w.description || '(no description)';
        const full = document.createElement('a');
        full.href = safeUrl(w.image_url) || '#';
        full.target = '_blank';
        full.rel = 'noopener';
        full.className = 'link-original';
        full.textContent = 'Open original';
        meta.append(title, badge, desc, full);

        const actions = document.createElement('div');
        actions.className = 'actions';
        if (!w.approved) {
            actions.append(makeButton('Approve', '', () =>
                act(() => api(`/api/admin/wallpapers/${w.id}/approve`, { method: 'POST' }))));
        }
        actions.append(makeButton('Delete', 'danger', () => {
            if (!confirm('Delete this wallpaper permanently?')) return;
            return act(() => api(`/api/admin/wallpapers/${w.id}`, { method: 'DELETE' }));
        }));

        item.append(img, meta, actions);
        box.appendChild(item);
    });
}

function renderMessages(list) {
    const box = $('#messages');
    box.replaceChildren();
    if (!list.length) { box.textContent = 'No messages.'; return; }

    list.forEach(m => {
        const item = document.createElement('div');
        item.className = 'item';

        const meta = document.createElement('div');
        meta.className = 'meta';
        const name = document.createElement('strong');
        name.textContent = m.username;
        meta.append(name);

        const when = formatDate(m.created_at);       // only present in Supabase mode
        if (when) {
            const date = document.createElement('small');
            date.textContent = when;
            meta.append(date);
        }
        const text = document.createElement('small');
        text.className = 'msg-text';
        text.textContent = m.text;
        meta.append(text);

        const actions = document.createElement('div');
        actions.className = 'actions';
        actions.append(makeButton('Delete', 'danger', () => {
            if (!confirm('Delete this message?')) return;
            return act(() => api(`/api/messages/${m.id}`, { method: 'DELETE' }));
        }));

        item.append(meta, actions);
        box.appendChild(item);
    });
}

async function loadAll() {
    setStatus('Loading...');
    try { sessionStorage.setItem(TOKEN_KEY, tokenInput.value.trim()); } catch { /* ignore */ }
    try {
        const [uploads, messages] = await Promise.all([api('/api/admin/wallpapers'), api('/api/get-messages')]);
        renderUploads(uploads);
        renderMessages(messages);
        setStatus(`${uploads.filter(u => !u.approved).length} pending upload(s), ${messages.length} message(s).`);
    } catch (e) {
        setStatus(e.message, true);
    }
}

purgeBtn.addEventListener('click', async () => {
    if (!pendingCount || !confirm('Delete ALL pending uploads permanently? This cannot be undone.')) return;
    purgeBtn.disabled = true;
    try {
        const result = await api('/api/admin/pending/purge', { method: 'POST' });
        await loadAll();
        setStatus(`Deleted ${result.removed} pending upload(s).`);
    } catch (e) {
        setStatus(e.message, true);
    } finally {
        purgeBtn.disabled = false;
    }
});

$('#logout').addEventListener('click', () => {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
    tokenInput.value = '';
    $('#uploads').replaceChildren();
    $('#messages').replaceChildren();
    uploadTools.hidden = true;
    setStatus('Logged out.');
});

$('#loadAll').addEventListener('click', loadAll);
tokenInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadAll(); });
if (tokenInput.value) loadAll();