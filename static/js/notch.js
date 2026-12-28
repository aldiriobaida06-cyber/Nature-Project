'use strict';
/* Hide Notch / Dynamic Island. Load AFTER script.js (uses its decodeImage). */
(() => {
    const HEIGHT = 0.17;
    const STOPS = [[0, 0.98], [0.35, 0.85], [0.7, 0.4], [1, 0]];   // same as .notch-shade in the CSS
    const IOS_MAX_AREA = 16777216;                                  // iOS canvas pixel limit

    const tool = document.getElementById('notchTool');
    const toggle = document.getElementById('notchToggle');
    const shade = document.getElementById('notchShade');
    const img = document.getElementById('modalImg');
    if (!tool || !toggle || !shade || !img) return;

    const phone = window.matchMedia('(max-width: 900px) and (orientation: portrait)');
    const on = () => !tool.hidden && toggle.checked;

    // Shows / hides the toggle and lays the shade over the visible photo (not the black bars).
    function sync() {
        const nw = img.naturalWidth, nh = img.naturalHeight;
        tool.hidden = !(nw && (nh > nw || phone.matches));
        shade.hidden = !on();
        if (shade.hidden) return;
        const k = Math.min(img.offsetWidth / nw, img.offsetHeight / nh);   // object-fit: contain
        shade.style.width = `${nw * k}px`;
        shade.style.height = `${nh * k * HEIGHT}px`;
        shade.style.left = `${img.offsetLeft + (img.offsetWidth - nw * k) / 2}px`;
        shade.style.top = `${img.offsetTop + (img.offsetHeight - nh * k) / 2}px`;
    }

    // Draws the gradient on a finished canvas. Call after blur / darken, before toBlob.
    // Pass the state captured at click time, so browsing on during a render cannot change the file.
    function apply(ctx, enabled = on()) {
        if (!enabled) return;
        const { width, height } = ctx.canvas;
        const h = height * HEIGHT;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        const g = ctx.createLinearGradient(0, 0, 0, h);
        STOPS.forEach(([p, a]) => g.addColorStop(p, `rgba(0,0,0,${a})`));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, h);
        ctx.restore();
    }

    // For downloads that never touched a canvas (original file, server-side crop).
    async function applyToBlob(blob) {
        const source = await decodeImage(blob);
        const w = source.naturalWidth || source.width;
        const h = source.naturalHeight || source.height;
        const k = window.GW_SAVE?.enabled ? Math.min(1, Math.sqrt(IOS_MAX_AREA / (w * h))) : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(w * k);
        canvas.height = Math.floor(h * k);
        try {
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas not available');
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            apply(ctx, true);
            return await new Promise((resolve, reject) => canvas.toBlob(
                b => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', 0.95));
        } finally {
            source.close?.();
            canvas.width = canvas.height = 0;
        }
    }

    toggle.addEventListener('change', sync);
    img.addEventListener('load', sync);
    phone.addEventListener('change', sync);
    new ResizeObserver(sync).observe(img);

    window.GWNotch = { on, apply, applyToBlob };
})();