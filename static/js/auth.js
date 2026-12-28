'use strict';

/* =====================================================================
   Green Wings: optional account + cloud favorites sync  (static/js/auth.js)

   - Guests: this file only wires a button. No network request, no Supabase code is downloaded.
   - The Supabase SDK (self-hosted, because the CSP says script-src 'self') is loaded
       * when someone opens the sign-in dialog, or
       * after the page is idle, if a saved login session exists on this device, or
       * at once when the URL carries an OAuth / e-mail-link result (?code=... / ?error=...).
   - Favorites stay in localStorage exactly as before (script.js). When signed in, every heart / un-heart
     is also written to public.user_favorites. Failed writes wait in a small queue and are retried.
   - Needs from script.js: window.GW_FAV, the 'gw:favtoggle' event, t(), applyI18n(), showToast()
     (all are global functions / objects in script.js, which loads first).
   Wrapped in an IIFE so none of its names can collide with script.js's top-level const / let.
   ===================================================================== */
(() => {
    const SDK_SRC = '/static/js/vendor/supabase.js?v=2.119.0';   // bump ?v= when you update the file
    const CONFIG_URL = '/api/auth-config';
    const DELETE_URL = '/api/account';
    const TABLE = 'user_favorites';
    const QUEUE_KEY = 'greenWingsFavQueue';
    const REFRESH_MS = 60_000;             // re-read the cloud list when the tab becomes visible, at most this often
    const PAGE = 1000;                     // PostgREST page size
    const MAX_CLOUD = 5000;                // never pull more than this many favorites
    const CLEAR_LOCAL_ON_SIGNOUT = false;  // true = also empty this device's favorites on sign-out (shared computers)
    const PROVIDERS = ['google', 'x'];
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Only these fields of a favorite are stored in / accepted from the cloud.
    const META_FIELDS = ['imageUrl', 'thumbUrl', 'thumbSrcset', 'fullUrl', 'rawUrl', 'downloadUrl', 'photoId',
        'title', 'authorName', 'authorUrl', 'subtitle', 'width', 'height', 'color', 'blurHash', 'lqip'];
    const URL_FIELDS = new Set(['imageUrl', 'thumbUrl', 'fullUrl', 'rawUrl', 'downloadUrl', 'authorUrl']);

    const $ = s => document.querySelector(s);
    const dlg = $('#authDialog');
    if (!dlg) return;                      // markup not installed: do nothing

    const tr = (key, vars) => (typeof t === 'function' ? t(key, vars) : key);
    const toast = (msg, isError) => { if (typeof showToast === 'function') showToast(msg, isError); };
    const retranslate = root => { if (typeof applyI18n === 'function') applyI18n(root); };

    const signInBtn = $('#authSignInBtn');
    const userBox = $('#authUser');
    const menuAuth = $('#menuAuth');
    const menuAuthText = $('#menuAuthText');
    const statusEl = $('#authStatus');
    const titleEl = $('#authTitle');
    const form = $('#authForm');
    const emailInput = $('#authEmailInput');
    const passwordInput = $('#authPasswordInput');

    /* ---------- state ---------- */
    let sb = null;                 // Supabase client once loaded
    let sbPromise = null;
    let user = null;               // { id, email, name } or null
    let mode = 'signin';           // 'signin' | 'signup' (the two share one view)
    let view = 'signin';           // signin | forgot | recovery | account
    let syncedFor = null;          // user id whose merge already ran in this page
    let lastPull = 0;
    let opener = null;
    let flushing = null;

    /* ---------- tiny helpers ---------- */
    const pickUser = u => (u ? {
        id: String(u.id || ''),
        email: typeof u.email === 'string' ? u.email : '',
        name: String((u.user_metadata && (u.user_metadata.user_name || u.user_metadata.name || u.user_metadata.full_name)) || '')
    } : null);

    // The login session Supabase keeps in localStorage ("sb-<project>-auth-token"): lets the header show the
    // signed-in state at once, without waiting for the SDK (no layout jump, no flash of "Sign In").
    function cachedUser() {
        try {
            for (const key of Object.keys(localStorage)) {
                if (/^sb-.+-auth-token$/.test(key)) {
                    const u = JSON.parse(localStorage.getItem(key)).user;
                    if (u && u.id) return pickUser(u);
                }
            }
        } catch { /* storage blocked or malformed: treat as signed out */ }
        return null;
    }

    function cleanAuthParams() {
        const u = new URL(location.href);
        let changed = false;
        ['code', 'error', 'error_code', 'error_description'].forEach(k => {
            if (u.searchParams.has(k)) { u.searchParams.delete(k); changed = true; }
        });
        if (changed) history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }

    function status(message, isError) {
        statusEl.hidden = !message;
        statusEl.textContent = message || '';
        statusEl.classList.toggle('is-error', !!isError);
    }

        function errorText(err) {
        console.error('[auth]', err);
        const code = err && err.code;
        const http = err && err.status;
        const msg = String((err && err.message) || '');
        if (code === 'invalid_credentials') return tr('auth_err_credentials');
        if (code === 'email_not_confirmed') return tr('auth_err_unconfirmed');
        if (code === 'weak_password') return tr('auth_err_weak');
        if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || http === 429) return tr('auth_err_rate');
        if (msg === 'unavailable') return tr('auth_err_unavailable');
        // Chrome/Edge: "Failed to fetch", Safari: "Load failed", Firefox: "NetworkError when attempting to fetch resource".
        // 'sdk' = our own loadScript() failure (the SDK file could not be downloaded, usually offline).
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (offline || msg === 'sdk' || (err && err.name === 'AuthRetryableFetchError') ||
            /failed to fetch|load failed|networkerror|network request failed/i.test(msg)) {
            return tr('auth_err_network');
        }
        return tr('auth_err_generic');
    }

    function setBusy(on) {
        dlg.querySelectorAll('.auth-provider, .auth-submit, .auth-danger-btn').forEach(b => { b.disabled = on; });
        dlg.setAttribute('aria-busy', String(on));
    }

    /* ---------- SDK loader (lazy) ---------- */
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = src;
            s.async = true;
            s.onload = resolve;
            s.onerror = () => reject(new Error('sdk'));
            document.head.appendChild(s);
        });
    }

    function getClient() {
        if (!sbPromise) {
            sbPromise = (async () => {
                const [config] = await Promise.all([
                    fetch(CONFIG_URL, { credentials: 'omit' }).then(r => {
                        if (!r.ok) throw new Error('unavailable');
                        return r.json();
                    }),
                    loadScript(SDK_SRC)
                ]);
                const client = window.supabase.createClient(config.url, config.key, {
                    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
                });
                // Never call other Supabase methods synchronously inside this callback (documented deadlock risk).
                client.auth.onAuthStateChange((event, session) => setTimeout(() => onSession(event, session), 0));
                sb = client;
                return client;
            })().catch(err => { sbPromise = null; throw err; });
        }
        return sbPromise;
    }

    /* ---------- dialog ---------- */
    const TITLES = { signin: 'auth_title_signin', signup: 'auth_title_signup', forgot: 'auth_title_forgot', recovery: 'auth_title_recovery', account: 'auth_title_account' };

    function paintMode() {
        const up = mode === 'signup';
        $('#authSubmitLabel').dataset.i18n = up ? 'auth_signup' : 'auth_signin';
        $('#authToggleMode').dataset.i18n = up ? 'auth_to_signin' : 'auth_to_signup';
        passwordInput.autocomplete = up ? 'new-password' : 'current-password';
        $('#authForgotBtn').hidden = up;
    }

    function setView(name) {
        view = name;
        dlg.querySelectorAll('[data-auth-view]').forEach(s => { s.hidden = s.dataset.authView !== name; });
        paintMode();
        titleEl.dataset.i18n = TITLES[name === 'signin' && mode === 'signup' ? 'signup' : name];
        $('#authDeleteConfirm').hidden = true;
        $('#authDeleteStart').hidden = false;
        retranslate(dlg);
        status('');
    }

    function openDialog(which) {
        if (typeof dlg.showModal !== 'function') return;
        const menu = $('.upload-trigger-wrapper');
        if (menu) menu.open = false;
        if (userBox) userBox.open = false;
        if (!dlg.open) {
            opener = document.activeElement;
            document.documentElement.classList.add('info-lock');
            dlg.showModal();
        }
        setView(which || (user ? 'account' : 'signin'));
        getClient().catch(err => status(errorText(err), true));       // warm up while the person reads the dialog
    }

    function closeDialog() { if (dlg.open) dlg.close(); }

        dlg.addEventListener('close', () => {
        if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('info-lock');
        form.reset();
        $('#authForgotForm').reset();
        $('#authRecoveryForm').reset();
        setBusy(false);
        if (opener && opener.isConnected) opener.focus();
        opener = null;
    });

    let pressedBackdrop = false;       // same rule as the info dialogs: a text selection ending on the backdrop must not close it
    dlg.addEventListener('pointerdown', e => { pressedBackdrop = e.target === dlg; });
    dlg.addEventListener('click', e => { if (e.target === dlg && pressedBackdrop) closeDialog(); });

    /* ---------- header UI ---------- */
    function setUser(u) {
        user = u;
        const on = !!u;
        signInBtn.hidden = on;
        userBox.hidden = !on;
        if (!on) userBox.open = false;
        if (on) {
            const label = u.email || u.name || tr('auth_account');
            const initial = (Array.from(label.trim())[0] || '?').toUpperCase();
            ['#authAvatar', '#authAvatarLg'].forEach(sel => { $(sel).textContent = initial; });
            ['#authEmail', '#authAccountEmail'].forEach(sel => { $(sel).textContent = label; });
        }
        menuAuthText.dataset.i18n = on ? 'auth_account' : 'auth_signin';
        menuAuthText.textContent = tr(menuAuthText.dataset.i18n);
    }

    signInBtn.addEventListener('click', () => openDialog('signin'));
    menuAuth.addEventListener('click', () => openDialog(user ? 'account' : 'signin'));
    $('#authManageBtn').addEventListener('click', () => openDialog('account'));
    $('#authSignOutBtn').addEventListener('click', signOut);
    $('#authSignOutBtn2').addEventListener('click', signOut);
    document.addEventListener('click', e => { if (userBox.open && !userBox.contains(e.target)) userBox.open = false; });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && userBox.open) { userBox.open = false; userBox.querySelector('summary').focus(); }
    });
    document.addEventListener('gw:langchange', () => { if (user) setUser(user); });

    /* ---------- dialog actions ---------- */
    dlg.addEventListener('click', e => {
        const provider = e.target.closest('[data-provider]');
        if (provider) { oauth(provider.dataset.provider); return; }
        const go = e.target.closest('[data-auth-goto]');
        if (go) setView(go.dataset.authGoto);
    });

    $('#authToggleMode').addEventListener('click', () => {
        mode = mode === 'signup' ? 'signin' : 'signup';
        setView('signin');
    });

    async function oauth(provider) {
        if (!PROVIDERS.includes(provider)) return;
        setBusy(true);
        status('');
        try {
            const client = await getClient();
            // On success the browser leaves this page for the provider, so there is nothing to do afterwards.
            const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + '/' } });
            if (error) throw error;
        } catch (err) {
            setBusy(false);
            status(errorText(err), true);
        }
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        if (dlg.getAttribute('aria-busy') === 'true') return;
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!EMAIL_RE.test(email)) { status(tr('auth_err_email'), true); emailInput.focus(); return; }
        if (password.length < 8) { status(tr('auth_err_pw_short'), true); passwordInput.focus(); return; }

        setBusy(true);
        status('');
        try {
            const client = await getClient();
            if (mode === 'signup') {
                const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + '/' } });
                if (error) throw error;
                if (!data.session) {                         // "Confirm email" is on (recommended): wait for the link
                    form.reset();
                    status(tr('auth_check_email'));
                }
            } else {
                const { error } = await client.auth.signInWithPassword({ email, password });
                if (error) throw error;
            }                                                // success is handled by onSession()
        } catch (err) {
            status(errorText(err), true);
        } finally {
            setBusy(false);
        }
    });

    $('#authForgotForm').addEventListener('submit', async e => {
        e.preventDefault();
        const email = $('#authForgotEmail').value.trim();
        if (!EMAIL_RE.test(email)) { status(tr('auth_err_email'), true); return; }
        setBusy(true);
        try {
            const client = await getClient();
            const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/' });
            if (error && (error.status === 429 || /rate/i.test(error.code || ''))) throw error;
            status(tr('auth_reset_sent'));                   // same message whether or not the address exists
        } catch (err) {
            status(errorText(err), true);
        } finally {
            setBusy(false);
        }
    });

    $('#authRecoveryForm').addEventListener('submit', async e => {
        e.preventDefault();
        const password = $('#authNewPassword').value;
        if (password.length < 8) { status(tr('auth_err_pw_short'), true); return; }
        setBusy(true);
        try {
            const client = await getClient();
            const { error } = await client.auth.updateUser({ password });
            if (error) throw error;
            toast(tr('auth_pw_updated'));
            setView('account');
        } catch (err) {
            status(errorText(err), true);
        } finally {
            setBusy(false);
        }
    });

    async function signOut() {
        if (userBox) userBox.open = false;
        try { await (await getClient()).auth.signOut(); } catch { /* the SIGNED_OUT event below still cleans the UI */ }
        if (user) onSession('SIGNED_OUT', null);             // in case the event never arrived (offline)
    }

    // Delete account: two-step confirmation inside the dialog (no confirm() popup), then DELETE /api/account.
    $('#authDeleteStart').addEventListener('click', () => {
        $('#authDeleteStart').hidden = true;
        $('#authDeleteConfirm').hidden = false;
        $('#authDeleteNo').focus();
    });
    $('#authDeleteNo').addEventListener('click', () => {
        $('#authDeleteConfirm').hidden = true;
        $('#authDeleteStart').hidden = false;
        $('#authDeleteStart').focus();
    });
    $('#authDeleteYes').addEventListener('click', async () => {
        setBusy(true);
        status('');
        try {
            const client = await getClient();
            const { data } = await client.auth.getSession();
            const token = data && data.session && data.session.access_token;
            if (!token) throw new Error('no session');
            const response = await fetch(DELETE_URL, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } });
            if (!response.ok) throw new Error(String(response.status));
            try { localStorage.removeItem(QUEUE_KEY); } catch { /* ignore */ }
            try { await client.auth.signOut({ scope: 'local' }); } catch { /* the account is gone; the local session is dropped anyway */ }
            onSession('SIGNED_OUT', null);
            closeDialog();
            toast(tr('auth_deleted'));
        } catch {
            status(tr('auth_err_delete'), true);
        } finally {
            setBusy(false);
        }
    });

    /* ---------- session changes ---------- */
    function onSession(event, session) {
        const u = session && session.user ? pickUser(session.user) : null;
        const hadUser = !!user;
        setUser(u);

        if (event === 'PASSWORD_RECOVERY') { openDialog('recovery'); return; }

        if (u) {
            if (dlg.open && (view === 'signin' || view === 'forgot')) {
                closeDialog();
            }
            if (syncedFor !== u.id) {
                syncedFor = u.id;
                initialSync(event === 'SIGNED_IN');
            }
        } else {
            syncedFor = null;
            if (event === 'SIGNED_OUT' && hadUser) {
                if (CLEAR_LOCAL_ON_SIGNOUT && window.GW_FAV) window.GW_FAV.replace([]);
                if (dlg.open && view === 'account') closeDialog();
                toast(tr('auth_signed_out'));
            }
        }
    }

    /* ---------- favorites sync ---------- */
    function cleanMeta(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const out = {};
        for (const key of META_FIELDS) {
            const v = raw[key];
            if (key === 'width' || key === 'height') {
                if (Number.isFinite(v) && v > 0 && v < 100000) out[key] = v;
            } else if (typeof v === 'string' && v.length <= 4200) {
                if (URL_FIELDS.has(key) && !/^(https:\/\/|\/static\/)/.test(v)) continue;   // no javascript:, data:, http: ...
                out[key] = v;
            }
        }
        return out.imageUrl ? out : null;
    }

    function packMeta(meta) {
        const clean = cleanMeta(meta);
        if (!clean) return null;
        if (JSON.stringify(clean).length > 15000) { delete clean.lqip; delete clean.thumbSrcset; }
        return clean;
    }

       async function pullCloud(client) {
        const out = [];
        if (!user) return out;
        const uid = user.id;
        for (let from = 0; from < MAX_CLOUD; from += PAGE) {
            const { data, error } = await client.from(TABLE)
                .select('photo_key, meta')
                .eq('user_id', uid)                      // belt and braces: RLS already enforces this
                .order('created_at', { ascending: true })
                .order('photo_key', { ascending: true })
                .range(from, from + PAGE - 1);
            if (error) throw error;
            for (const row of data) {
                const meta = cleanMeta(row.meta);
                if (meta && typeof row.photo_key === 'string') out.push({ key: row.photo_key, meta });
            }
            if (data.length < PAGE) break;
        }
        return out;
    }

    async function pushRows(client, rows) {
        for (let i = 0; i < rows.length; i += 200) {
            const { error } = await client.from(TABLE).upsert(rows.slice(i, i + 200), { onConflict: 'user_id,photo_key' });
            if (error) throw error;
        }
    }

    // Offline-safe queue: { uid, ops: { photoKey: meta | null } }  (null = delete)
    function readQueue() {
        try {
            const q = JSON.parse(localStorage.getItem(QUEUE_KEY));
            if (q && user && q.uid === user.id && q.ops && typeof q.ops === 'object') return q.ops;
        } catch { /* ignore */ }
        return {};
    }
    function writeQueue(ops) {
        try {
            if (user && Object.keys(ops).length) localStorage.setItem(QUEUE_KEY, JSON.stringify({ uid: user.id, ops }));
            else localStorage.removeItem(QUEUE_KEY);
        } catch { /* storage full / blocked: the next login merge repairs additions */ }
    }

        function flush() {
        if (flushing) return flushing;
        flushing = (async () => {
            try {
                if (!user) return false;
                const uid = user.id;                       // captured once: a sign-out mid-flush cannot change it
                const client = await getClient();
                for (let round = 0; round < 5; round++) {
                    const ops = readQueue();
                    const keys = Object.keys(ops);
                    if (!keys.length) return true;
                    const base = Date.now();
                    const adds = keys.filter(k => ops[k]).map((k, i) => ({
                        user_id: uid, photo_key: k, meta: ops[k], created_at: new Date(base + i).toISOString()
                    }));
                    const dels = keys.filter(k => !ops[k]);
                    if (adds.length) await pushRows(client, adds);
                    for (let i = 0; i < dels.length; i += 50) {
                        const { error } = await client.from(TABLE)
                            .delete()
                            .eq('user_id', uid)              // only ever this user's rows
                            .in('photo_key', dels.slice(i, i + 50));
                        if (error) throw error;
                    }
                    const now = readQueue();                      // drop only the ops we really sent
                    keys.forEach(k => { if (JSON.stringify(now[k]) === JSON.stringify(ops[k])) delete now[k]; });
                    writeQueue(now);
                }
                return true;
            } catch (err) {
                console.warn('Favorites sync will retry:', err && err.message);
                return false;
            } finally {
                flushing = null;
            }
        })();
        return flushing;
    }

    // First sync after a login: cloud list + this device's list are merged (nothing is lost), then pushed back.
    async function initialSync(announce) {
        const fav = window.GW_FAV;
        if (!fav) return;
        try {
            const client = await getClient();
            await flush();
            const cloud = await pullCloud(client);
            const cloudKeys = new Set(cloud.map(r => r.key));
            const localOnly = fav.all().filter(f => !cloudKeys.has(fav.key(f.imageUrl)));
            const base = Date.now();
            const rows = localOnly.map((f, i) => ({ meta: packMeta(f), key: fav.key(f.imageUrl), i }))
                .filter(r => r.meta)
                .map(r => ({ user_id: user.id, photo_key: r.key, meta: r.meta, created_at: new Date(base + r.i).toISOString() }));
            if (rows.length) await pushRows(client, rows);
            fav.replace([...cloud.map(r => r.meta), ...localOnly]);
            lastPull = Date.now();
            if (announce) toast(tr('auth_welcome'));
        } catch (err) {
            console.warn('Initial favorites sync failed:', err);
            syncedFor = null;                                    // try again on the next session event
            toast(tr('auth_err_sync'), true);
        }
    }

    // Heart / un-heart on this device -> queue + push (guests never reach this code path).
    document.addEventListener('gw:favtoggle', e => {
        if (!user || !window.GW_FAV) return;
        const { key, added, meta } = e.detail || {};
        if (!key) return;
        const ops = readQueue();
        ops[key] = added ? packMeta(meta) : null;
        if (added && !ops[key]) { delete ops[key]; }
        writeQueue(ops);
        flush();
    });

    // Another device may have changed the list: re-read it when the tab comes back (at most once a minute).
    async function refresh() {
        const fav = window.GW_FAV;
        if (!user || !sb || !fav) return;
        lastPull = Date.now();
        try {
            if (!(await flush())) return;
            const cloud = await pullCloud(sb);
            const byKey = new Map(cloud.map(r => [r.key, r.meta]));
            const ops = readQueue();                             // changes made while we were reading
            Object.entries(ops).forEach(([k, m]) => { if (m) byKey.set(k, m); else byKey.delete(k); });
            const next = [...byKey.values()];
            const current = fav.all();
            const same = next.length === current.length && next.every((m, i) => fav.key(m.imageUrl) === fav.key(current[i].imageUrl));
            if (!same) fav.replace(next);
        } catch { /* offline: keep the local list */ }
    }
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && user && Date.now() - lastPull > REFRESH_MS) refresh();
    });
    window.addEventListener('online', () => { if (user) flush(); });

    /* ---------- boot ---------- */
    (function boot() {
        const cached = cachedUser();
        if (cached) setUser(cached);
        paintMode();

        const params = new URLSearchParams(location.search);
        const failed = params.has('error') || params.has('error_code') || params.has('error_description');
        const returning = params.has('code') || failed;

        if (failed) toast(tr('auth_err_oauth'), true);           // never echo the URL's own text: it is not trustworthy

        if (returning) {
            // Finish the login / confirmation / reset that brought the person back, then tidy the address bar.
            getClient()
                .then(client => client.auth.initialize())
                .then(result => { if (result && result.error && !failed) toast(tr('auth_err_link'), true); })
                .catch(() => toast(tr('auth_err_unavailable'), true))
                .finally(cleanAuthParams);
        } else if (cached) {
            const start = () => getClient().catch(() => { /* offline: the cached header state stays */ });
            if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 4000 });
            else setTimeout(start, 2000);
        }
    })();
})();