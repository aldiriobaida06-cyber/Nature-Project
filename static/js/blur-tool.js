'use strict';

/* =====================================================================
   Smart Background Blur Tool (Lightbox) + Paired Lock + Home Screen Set
   Load AFTER script.js:  <script src="/static/js/blur-tool.js?v5" defer></script>

   - Live preview: CSS filter + transform on #modalImg only (GPU, no <canvas> while dragging).
   - Download: blur = 0 -> the existing handler in script.js runs untouched.
               blur > 0 -> this file renders the image on an off-screen <canvas>, saves it, frees it.
   - Lock + Home Set: one source image, two screen-sized JPEGs (crisp lock, blurred + dimmed home),
     one download notification per set.
   - iOS / iPadOS: buttons marked data-save (and the Lock + Home set) go through window.GW_SAVE
     (defined in script.js): the system share sheet ("Save Image" = Photos). Everywhere else the
     plain blob downloads below run exactly as before.
   Uses these globals from script.js: TRANSLATIONS, applyI18n, t, showToast, trackDownload,
   decodeImage, coverRect, smartSize, sizedUrl, wallpaperRegistry, lbItems, lbIndex, GW_SAVE.
   ===================================================================== */
(function () {
    const range = document.getElementById('blurRange');
    const out = document.getElementById('blurValue');
    const img = document.getElementById('modalImg');
    if (!range || !out || !img) return;

    const MAX_BLUR = 30;
    const PREVIEW_ZOOM = 1.05;            // hides the faded edges the blur creates
    const MAX_CANVAS_PIXELS = 16000000;   // iOS Safari canvas limit is ~16.7 MP
    const BACKDROP_W = 48;


    applyI18n(range.closest('.blur-tool') || document);

    // Safari has no ctx.filter: detect it (read-back test) and use a down/up-scale fallback.
    const FILTER_OK = (() => {
        try {
            const ctx = document.createElement('canvas').getContext('2d');
            if (!ctx || !('filter' in ctx)) return false;
            ctx.filter = 'blur(2px)';
            return ctx.filter === 'blur(2px)';
        } catch { return false; }
    })();

    /* ---------- live preview (CSS only) ---------- */

    function setBlur(raw) {
        const v = Math.max(0, Math.min(MAX_BLUR, Math.round(Number(raw) || 0)));
        range.value = String(v);
        range.style.setProperty('--pct', (v / MAX_BLUR * 100) + '%');
        range.setAttribute('aria-valuetext', v + ' px');
        out.textContent = v + 'px';
        if (v > 0) {
            img.style.filter = `blur(${v}px)`;
            img.style.transform = `scale(${PREVIEW_ZOOM})`;
            img.classList.add('is-blurred');
        } else {
            img.style.filter = '';
            img.style.transform = '';
            img.classList.remove('is-blurred');
        }
    }

    range.addEventListener('input', () => setBlur(range.value));
    // Arrow keys on the slider must not also flip to the previous / next wallpaper.
    range.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });

    window.GWBlur = { reset: () => setBlur(0), value: () => Number(range.value) };
    setBlur(0);

    /* ---------- canvas helpers ---------- */

    function capDims(w, h) {
        const px = w * h;
        if (px <= MAX_CANVAS_PIXELS) return { w, h };
        const k = Math.sqrt(MAX_CANVAS_PIXELS / px);
        return { w: Math.max(1, Math.floor(w * k)), h: Math.max(1, Math.floor(h * k)) };
    }

    // Width (CSS px) at which the whole photo is shown in the preview (object-fit: contain letterboxing).
    function previewWidth(meta) {
        const nw = img.naturalWidth || (meta && meta.width) || 0;
        const nh = img.naturalHeight || (meta && meta.height) || 0;
        const cw = img.clientWidth, ch = img.clientHeight;
        if (!nw || !nh || !cw || !ch) return cw || 0;
        return Math.min(cw, ch * nw / nh);
    }

    // Same-origin files just load. External ones: a cache-buster stops the browser from re-using a
    // cached NON-CORS copy of the image for this CORS request.
    function corsFresh(url) {
        try {
            const u = new URL(url, location.href);
            if (u.origin !== location.origin) u.searchParams.set('cw', '1');
            return u.toString();
        } catch { return url; }
    }

    function loadImageCors(url) {
        return new Promise((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = 'anonymous';           // required, or the canvas gets tainted and toBlob() throws
            el.decoding = 'async';
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Image failed to load'));
            el.src = corsFresh(url);
        });
    }

    // Preferred: fetch (CORS) -> Blob -> decode. Pixels then come from memory, so the canvas can never be
    // tainted and no blob: image URL is needed (works with the strict CSP). Fallback: <img crossOrigin="anonymous">.
    async function loadSource(url) {
        try {
            const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await decodeImage(await res.blob());
        } catch (err) {
            console.warn('Fetch path failed, trying a CORS <img>:', err);
            return loadImageCors(url);
        }
    }

    // Very small copy of the photo, stretched under the blurred one, so edges fade into the photo's own
    // colours instead of transparent (= black in a JPEG).
    function paintBackdrop(ctx, source, rect, outW, outH) {
        const tiny = document.createElement('canvas');
        tiny.width = BACKDROP_W;
        tiny.height = Math.max(1, Math.round(BACKDROP_W * outH / outW));
        const tctx = tiny.getContext('2d');
        if (tctx) {
            tctx.imageSmoothingQuality = 'high';
            tctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, tiny.width, tiny.height);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(tiny, 0, 0, outW, outH);
        }
        tiny.width = tiny.height = 0;
    }

    // Safari fallback: repeated halving, then one smooth upscale (approximates a Gaussian blur).
    function softBlur(canvas, ctx, sigma) {
        const w = canvas.width, h = canvas.height;
        const factor = Math.max(2, sigma * 2.4);
        const tw = Math.max(1, Math.round(w / factor));
        const th = Math.max(1, Math.round(h / factor));
        const temps = [];
        let cur = canvas, cw = w, ch = h;
        while (cw > tw || ch > th) {
            const nw = Math.max(tw, Math.ceil(cw / 2));
            const nh = Math.max(th, Math.ceil(ch / 2));
            const c = document.createElement('canvas');
            c.width = nw;
            c.height = nh;
            const cx = c.getContext('2d');
            cx.imageSmoothingQuality = 'high';
            cx.drawImage(cur, 0, 0, nw, nh);
            temps.push(c);
            cur = c; cw = nw; ch = nh;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(cur, 0, 0, w, h);
        temps.forEach(c => { c.width = c.height = 0; });
    }

    /* ---------- render ---------- */

    async function renderBlurredBlob(button, meta, blur) {
        const notch = !!window.GWNotch?.on();
        let url, outW = 0, outH = 0, cover = false;

        const screenMeta = button.dataset.mode === 'screen' ? wallpaperRegistry.get(button.dataset.key) : null;
        if (screenMeta && screenMeta.rawUrl && screenMeta.width && screenMeta.height) {
            // "Download for my screen": same size + same centred crop as the normal screen download.
            const size = smartSize(screenMeta);
            const scale = Math.min(1, Math.max(size.w / screenMeta.width, size.h / screenMeta.height));
            url = sizedUrl(screenMeta.rawUrl, { w: Math.max(1, Math.ceil(screenMeta.width * scale)), fit: 'max', fm: 'jpg', q: 90 });
            outW = size.w;
            outH = size.h;
            cover = true;
        } else {
            // "Download original" / uploads: full resolution, limited only by what a canvas can hold.
            url = button.dataset.downloadUrl;
            if (!url) throw new Error('No download URL');
            if (meta && meta.rawUrl && meta.width && meta.height) {
                const c = capDims(meta.width, meta.height);
                url = sizedUrl(url, { w: c.w, fit: 'max', fm: 'jpg', q: 90 });
            }
        }

        const source = await loadSource(url);
        let canvas = null;
        try {
            const iw = source.naturalWidth || source.width;
            const ih = source.naturalHeight || source.height;
            if (!iw || !ih) throw new Error('Empty image');
            if (!cover) ({ w: outW, h: outH } = capDims(iw, ih));
            const rect = cover ? coverRect(iw, ih, outW, outH, cropFocus.get(screenMeta.imageUrl))
                   : { sx: 0, sy: 0, sw: iw, sh: ih };

            // Blur radius scaled from preview pixels to canvas pixels, so the file looks like the preview.
            const dispW = previewWidth(meta) || iw;
            const sigma = Math.max(0.5, blur * (iw / dispW) * (outW / rect.sw) * PREVIEW_ZOOM);

            canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas not available');

            paintBackdrop(ctx, source, rect, outW, outH);

            const dw = outW * PREVIEW_ZOOM, dh = outH * PREVIEW_ZOOM;      // same 5% zoom as the preview
            const dx = (outW - dw) / 2, dy = (outH - dh) / 2;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if (FILTER_OK) {
                ctx.filter = `blur(${sigma}px)`;
                ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
                ctx.filter = 'none';
            } else {
                ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
                softBlur(canvas, ctx, sigma);
            }
            window.GWNotch?.apply(ctx, notch);
            return await new Promise((resolve, reject) => {
                canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', 0.92);
            });
        } finally {
            if (typeof source.close === 'function') source.close();
            if (canvas) { canvas.width = 0; canvas.height = 0; }           // free the pixel buffer right away
        }
    }

    function saveBlob(blob, filename) {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    async function downloadBlurred(button, blur) {
        const meta = lbItems[lbIndex];
        const label = button.querySelector('.btn-label') || button;
        const originalText = label.textContent;
        label.textContent = t('downloading');
        button.disabled = true;
        try {
            // iOS / iPadOS "Save to Photos" buttons (data-save, set in script.js) use the share sheet; everything else is unchanged.
            const save = button.dataset.save === '1' && !!(window.GW_SAVE && window.GW_SAVE.enabled);
            const saveKey = save ? `blur|${button.dataset.key || button.dataset.downloadUrl || ''}|${blur}|${JSON.stringify(cropFocus.get(button.dataset.key))}|${!!window.GWNotch?.on()}` : '';
            const kept = save ? window.GW_SAVE.take(saveKey) : null;   // finished file from a blocked / dismissed share: no re-render
            const blob = kept ? kept[0].blob : await renderBlurredBlob(button, meta, blur);
            const fileName = `green-wings-${button.dataset.photoId || Date.now()}-blurred.jpg`;

            let outcome = 'downloaded';
            if (save) outcome = await window.GW_SAVE.deliver([{ blob, name: fileName }], { key: saveKey });
            else saveBlob(blob, fileName);

            const photoId = button.dataset.photoId;
            if (outcome !== 'cancelled' && !(kept && kept.counted)) {   // a dismissed sheet is not a download
                trackDownload(photoId, meta && meta.photoId === photoId ? meta.downloadLocation : '');
            }
            if (outcome === 'retry') showToast(t('save_retry'));
            else if (outcome === 'downloaded') showToast(t('dl_ok'));
            // 'shared': the system sheet already confirmed it. 'cancelled': nothing to report.
        } catch (error) {
            console.error('Blurred download failed:', error);
            showToast(t('dl_blur_fail'), true);
        } finally {
            const key = label.dataset && label.dataset.i18n;
            if (key) {
                let vars;
                try { vars = label.dataset.i18nVars ? JSON.parse(label.dataset.i18nVars) : undefined; } catch { /* ignore */ }
                label.textContent = t(key, vars);
            } else {
                label.textContent = originalText;
            }
            button.disabled = false;
        }
    }

    /* ---------- Paired Lock + Home Screen Set ----------
       Lock image: the exact "Download for my screen" crop, no effects.
       Home image: same crop, soft blur + a dark dim so app icons stay legible.
       The source is fetched ONCE (a CDN image request, not an Unsplash API call) and rendered twice.
       trackDownload() runs exactly once per set. */

    const SET_HOME_BLUR_PX = 14;      // CSS px as seen on the visitor's own screen (scaled to the file's pixels)
    const SET_HOME_DIM = 0.18;        // black overlay on the home image (18%)
    const SET_JPEG_QUALITY = 0.92;
    const SET_SAVE_GAP_MS = 500;      // pause between the two saves so browsers don't drop the second one
    let setBusy = false;

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    // Used by GW_SAVE (iOS) when the share sheet cannot take both files together: the old two-download behaviour.
    function saveSetFiles(items) {
        items.forEach((item, i) => {
            if (i === 0) saveBlob(item.blob, item.name);
            else setTimeout(() => saveBlob(item.blob, item.name), i * SET_SAVE_GAP_MS);
        });
    }

    // Which file to load and which output size to make (same rules as "Download for my screen").
    function setPlan(meta) {
        const size = smartSize(meta);
        let url;
        if (meta.rawUrl && meta.width && meta.height) {
            const scale = Math.min(1, Math.max(size.w / meta.width, size.h / meta.height));
            url = sizedUrl(meta.rawUrl, { w: Math.max(1, Math.ceil(meta.width * scale)), fit: 'max', fm: 'jpg', q: 90 });
        } else {
            url = meta.downloadUrl || meta.imageUrl;     // uploads and the static cards
        }
        return { url, size };
    }

    function canvasToJpeg(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', SET_JPEG_QUALITY);
        });
    }

    async function renderLockBlob(source, rect, size, notch) {
        const canvas = document.createElement('canvas');
        canvas.width = size.w;
        canvas.height = size.h;
        try {
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas not available');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, size.w, size.h);
            window.GWNotch?.apply(ctx, notch);
            return await canvasToJpeg(canvas);
        } finally {
            canvas.width = canvas.height = 0;
        }
    }

    async function renderHomeBlob(source, rect, size, notch) {
        // 14 CSS px on the visitor's screen -> pixels of this file (so it looks the same on a 3x phone and a 1x monitor)
        const cssW = size.w <= size.h
            ? Math.min(screen.width, screen.height)
            : Math.max(screen.width, screen.height);
        const sigma = Math.max(0.5, SET_HOME_BLUR_PX * size.w / (cssW || size.w));
        const zoom = Math.max(PREVIEW_ZOOM, 1 + Math.min(0.15, 2 * sigma / size.w));   // hides blur-faded edges

        const canvas = document.createElement('canvas');
        canvas.width = size.w;
        canvas.height = size.h;
        try {
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas not available');

            paintBackdrop(ctx, source, rect, size.w, size.h);

            const dw = size.w * zoom, dh = size.h * zoom;
            const dx = (size.w - dw) / 2, dy = (size.h - dh) / 2;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if (FILTER_OK) {
                ctx.filter = `blur(${sigma}px)`;
                ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
                ctx.filter = 'none';
            } else {
                ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, dx, dy, dw, dh);
                softBlur(canvas, ctx, sigma);
            }

            ctx.fillStyle = `rgba(0, 0, 0, ${SET_HOME_DIM})`;
            ctx.fillRect(0, 0, size.w, size.h);
            window.GWNotch?.apply(ctx, notch);
            return await canvasToJpeg(canvas);
        } finally {
            canvas.width = canvas.height = 0;
        }
    }

    async function downloadSet(button) {
        const meta = lbItems[lbIndex];
        if (!meta || setBusy) return;
        setBusy = true;
        const notch = !!window.GWNotch?.on();

        const label = button.querySelector('.btn-label') || button;
        label.textContent = t('downloading');
        button.disabled = true;

        let source = null;
        try {
            const share = !!(window.GW_SAVE && window.GW_SAVE.enabled);   // iOS / iPadOS: ONE share sheet with both files
           const setKey = share ? 'set|' + (meta.photoId || meta.imageUrl) + JSON.stringify(cropFocus.get(meta.imageUrl)) + '|' + notch : '';
            const kept = share ? window.GW_SAVE.take(setKey) : null;      // finished pair kept after a blocked / dismissed share
            let lockBlob, homeBlob;
            if (kept && kept.length === 2) {
                lockBlob = kept[0].blob;
                homeBlob = kept[1].blob;
            } else {
                const { url, size } = setPlan(meta);
                source = await loadSource(url);
                const iw = source.naturalWidth || source.width;
                const ih = source.naturalHeight || source.height;
                if (!iw || !ih) throw new Error('Empty image');
               const rect = coverRect(iw, ih, size.w, size.h, cropFocus.get(meta.imageUrl));

                lockBlob = await renderLockBlob(source, rect, size, notch);
                homeBlob = await renderHomeBlob(source, rect, size, notch);
            }

            const base = `green-wings-${meta.photoId || Date.now()}`;

            if (share) {
                // One share call with both files. If the sheet can't take two files, GW_SAVE runs saveSetFiles
                // (the old two downloads); share is never called twice in a row.
                const outcome = await window.GW_SAVE.deliver(
                    [{ blob: lockBlob, name: `${base}-lock.jpg` }, { blob: homeBlob, name: `${base}-home.jpg` }],
                    { key: setKey, fallback: saveSetFiles }
                );
                // Exactly ONE notification per set (Unsplash guideline); not for a dismissed sheet or a retry that was already reported.
                if (outcome !== 'cancelled' && !(kept && kept.counted)) trackDownload(meta.photoId, meta.downloadLocation || '');
                if (outcome === 'shared') showToast(t('save_set_ok'));
                else if (outcome === 'retry') showToast(t('save_retry'));
                else if (outcome === 'downloaded') showToast(t('dl_set_ok'));
            } else {
                // Desktop and Android: unchanged.
                // Exactly ONE download notification per set (Unsplash guideline). No-op for uploads: they have no photoId.
                trackDownload(meta.photoId, meta.downloadLocation || '');

                saveBlob(lockBlob, `${base}-lock.jpg`);
                await wait(SET_SAVE_GAP_MS);
                saveBlob(homeBlob, `${base}-home.jpg`);
                showToast(t('dl_set_ok'));
            }
        } catch (error) {
            console.error('Lock + Home set failed:', error);
            showToast(t('dl_set_fail'), true);
        } finally {
            if (source && typeof source.close === 'function') source.close();
            label.textContent = t(label.dataset.i18n || 'dl_set');     // follows the current language
            button.disabled = false;
            setBusy = false;
        }
    }

    document.addEventListener('click', e => {
        const button = e.target.closest('#detailActions .set-btn');
        if (!button || button.disabled) return;
        e.preventDefault();
        downloadSet(button);
    });

    // Capture phase: runs BEFORE the existing download handler in script.js. Blur 0 -> we return and
    // that handler runs exactly as before. Blur > 0 -> we take over and stop it.
    document.addEventListener('click', e => {
        const button = e.target.closest('#detailActions .download-btn');
        if (!button || button.dataset.action === 'share' || button.disabled) return;
        const blur = Number(range.value);
        if (!(blur > 0)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        downloadBlurred(button, blur);
    }, true);
})();