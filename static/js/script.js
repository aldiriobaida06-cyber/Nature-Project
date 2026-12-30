'use strict';

const $ = sel => document.querySelector(sel);

/* =====================================================================
   i18n (EN / AR)
   - Static texts:  data-i18n="key"                      -> textContent
   - Attributes:    data-i18n-attr="placeholder:key;aria-label:key2"
   - Dynamic texts: t('key', { vars })
   Only textContent / setAttribute are used (never innerHTML), so the
   existing XSS protections are untouched.
     Search keywords are translated to English on the client before /api/photos is called
   (see "multilingual search keyword mapping" below). No translation API is used.
   ===================================================================== */

const LANG_KEY = 'greenWingsLang';
const LANGS = ['en', 'ar', 'de', 'es', 'nl', 'fr'];
const RTL_LANGS = new Set(['ar']);
const I18N_ATTRS = new Set(['placeholder', 'aria-label', 'alt', 'title', 'content']);   // whitelist
const THUMB_WIDTH = 300;
// \u2066 ... \u2069 = invisible "keep left-to-right" isolates, so numbers / file names don't get scrambled in RTL text.
const TRANSLATIONS = {
    en: {
        section_latest: 'Discover Nature Wallpapers',     // en
        doc_title: 'Green Wings - HD Wallpapers',
        no_results: 'Sorry, we couldn\'t find any results for this search. Please try different keywords.',
        meta_desc: 'Free high-definition nature wallpapers: mountains, forests and oceans.',
        lang_aria: 'Language',
        nav_aria: 'Main',
        menu: 'Menu',
        footer_impressum: 'Impressum',
        footer_privacy: 'Privacy Policy',
        impressum_title: 'Impressum (Legal Notice)',
        detail_dimensions: 'Dimensions',
        detail_quality: 'Quality',
        nav_home: 'Home',
        nav_forests: 'Forests',
        nav_mountains: 'Mountains',
        nav_oceans: 'Oceans',
        nav_favorites: 'Favorites',
        search_placeholder: 'Search wallpapers...',
        search_aria: 'Search wallpapers',
        search_btn: 'Search',
        theme_to_light: 'Switch to light mode',
        theme_to_dark: 'Switch to dark mode',
        upload: 'Upload',
        upload_choose: 'Choose Wallpaper (e.g. Alps Mountain.jpg)',
        upload_title_ph: 'Wallpaper Title',
        upload_title_aria: 'Wallpaper title',
        upload_desc_ph: 'Short Description',
        upload_desc_aria: 'Short description',
        upload_submit: 'Upload & Submit',
        upload_note: 'Uploads are published after a quick review.',
        hero_title: 'Bring Nature\'s Beauty to your Screen',
        hero_desc: 'Discover and download thousands of free high-definition wallpapers of majestic mountains and mysterious forests.',
        section_favorites: 'Your favorites',
        results_for: 'Results for “{q}”',
        orient_aria: 'Orientation',
        orient_all: 'All',
        blur_label: 'Background blur',
        notch_label: 'Hide Notch / Dynamic Island',
        blur_aria: 'Blur amount',
        dl_set: 'Download Lock + Home Set',
        dl_set_ok: 'Lock + Home set saved. Use the -lock file on your lock screen and the -home file on your home screen.',
        dl_set_fail: 'Could not create the Lock + Home set. Please try again.',
        dl_blur_fail: 'Could not create the blurred image. Please try again, or set the blur to 0.',
        orient_landscape: 'Landscape',
        orient_portrait: 'Portrait',
        card1_title: 'Sunlight Through Trees',
        card1_desc: 'Stunning photography of dense Amazon rainforests.',
        card2_title: 'Alps Mountain Peaks',
        card2_desc: 'Breathtaking snow-capped mountain backdrop at sunset.',
        card3_title: 'Magical Green Valley',
        card3_desc: 'A crystal clear lake reflecting pure New Zealand nature.',
        dl_full: 'Download Full Size',
        dl_screen: 'Download for my screen ({w}×{h})',
        dl_original: 'Download original',
        downloading: 'Downloading...',
        dl_ok: 'Download successful! You can now set it as your device wallpaper from your downloads folder.',
        dl_fail: 'Download failed, so the image opened in a new tab. Long-press or right-click it to save.',
        load_more: 'Load more',
        loading: 'Loading...',
        try_again: 'Try again',
        contact_title: 'Contact Us',
        contact_sub: 'Have feedback or a wallpaper request? Send us a message.',
        name_ph: 'Write your name here',
        name_aria: 'Your name',
        msg_ph: 'Write your message here',
        msg_aria: 'Your message',
        send_btn: 'Send Now!',
        footer: 'Made with love for nature lovers 2026 | Green Wings Wallpapers',
        modal_aria: 'Wallpaper preview',
        close_preview: 'Close preview',
        prev_wp: 'Previous wallpaper',
        next_wp: 'Next wallpaper',
        back_top: 'Go to top',
        fav_add: 'Add to favorites',
        fav_remove: 'Remove from favorites',
        photo_by: 'Photo by {name} on {site}',
        by_name: 'By {name}',
        unknown: 'Unknown',
        wp_default: 'Nature Wallpaper',
        wp_untitled: 'Untitled Wallpaper',
        sub_favorite: 'Favorite',
        sub_uploaded: 'Uploaded by a Green Wings visitor',
        empty_search_h: 'No Nature Wallpapers Found',
        empty_search_t: 'We couldn\'t find a match for that search. Try a keyword like "forest", "mountains", "ocean" or "sunset" instead.',
        empty_fav_h: 'No Favorites Yet',
        empty_fav_t: 'Tap the heart on any wallpaper to save it here.',
        err_more: 'Could not load more wallpapers.',
        err_server: 'Failed to load images from server.',
        err_generic: 'Sorry, unable to load images at the moment.',
        no_more: 'No more wallpapers found for this search.',
        enter_keyword: 'Please enter a keyword to search!',
        fill_contact: 'Please enter your name and message first!',
        contact_ok: 'Thank you! Your message has been sent. We will get back to you soon.',
        contact_err: 'An error occurred while sending your message.',
        server_err: 'Could not connect to the server; ensure that it is running.',
        upload_pick: 'Please choose an image file to upload.',
        upload_type: 'Only JPG, PNG or WEBP images can be uploaded.',
        upload_big: 'That image is too large (max 10 MB).',
        uploading: 'Uploading...',
        upload_fail: 'Upload failed',
        upload_ok: 'Thank you! Your wallpaper was uploaded and will appear after it has been reviewed.',
        upload_generic: 'Something went wrong during upload.',
        fav_storage: 'Could not save favorites (storage unavailable).',
        share_link: 'Copy link',
        link_copied: 'Link copied',
        photo_missing: 'This photo is no longer available.',
        wotd_title: 'Wallpaper of the Day',
        wotd_view: 'View wallpaper',
        wotd_open_aria: 'Open Wallpaper of the Day: {title}',
        // Quick filter pills (labels only: the search keywords stay English in data-category)
        cat_aria: 'Categories',
        cat_all: 'All',
        cat_forests: 'Forests',
        cat_mountains: 'Mountains',
        cat_nature: 'Nature',
        cat_sky: 'Sky',
        cat_water: 'Water',
        cat_oceans: 'Oceans',
        cat_minimal: 'Minimal',
        cat_night: 'Night',
        cat_abstract: 'Abstract',
        // Dominant color filter
        color_aria: 'Filter by color',
        color_all: 'All colors',
        color_green: 'Green',
        color_black: 'Black',
        color_white: 'White',
        color_blue: 'Blue',
        color_orange: 'Orange',
        color_purple: 'Purple',
        color_neutral: 'Neutral / Earth',
        color_none: 'No wallpapers match this color yet. Try another color.',
        color_no_more: 'No more wallpapers in this color for this search.',
        filters: 'Filters',
        filters_active: 'Filters ({n} active)',
        filters_color: 'Color',
        save_screen: 'Save to Photos ({w}×{h})',
        save_photos: 'Save to Photos',
       save_retry: 'Downloaded to your Files app instead. Tap the button again to save it to Photos.',
        save_set: 'Save Lock + Home Set to Photos',
        save_set_ok: 'Saved to Photos: use the sharp image for your lock screen and the blurred, darker one for your home screen.',
        footer_nav_aria: 'Footer',
        footer_about: 'About',
        support_btn: 'Buy me a coffee',
        support_aria: 'Buy me a coffee on Ko-fi (opens in a new tab)',
        info_close: 'Close',
        about_title: 'About Green Wings',
        about_lead: 'Green Wings Wallpapers is a fast, privacy-friendly home for curated 4K nature and aesthetic wallpapers: forests, mountains, oceans, quiet skies and minimal scenes.',
        about_h_found: 'What you’ll find',
        about_f1: 'Free high-definition wallpapers, sized for your screen when you download.',
        about_f2: 'Built-in tools: Gradient Studio for custom gradient wallpapers, background blur and a Wallpaper of the Day.',
        about_f3: 'Search, color and orientation filters, and favorites saved on your device, with optional cloud sync through a free account.',
        about_f4: 'Dark and light themes, six languages, and offline support as an installable app.',
        about_h_credits: 'Photo credits',
        about_credits: 'Most photos come from Unsplash and are credited to their photographers. Visitors can also upload wallpapers, which are published after a quick review.',
        privacy_title: 'Privacy Policy',
        impressum_note: "Legally binding German version, with an English courtesy translation (§ 5 DDG).",
        pp_binding: "The German version is the legally binding one (switch the site language to DE).",
        pp_h_ctrl: "1. Controller",
        pp_ctrl: "The controller within the meaning of the GDPR is:",
        pp_h_local: "2. Data stored on your device",
        pp_h_host: "3. Hosting (Render)",
        pp_host1: "This website and its server software are hosted by Render Services, Inc., USA (“Render”). When you visit the site, Render’s servers automatically process technical server log files, which can include your IP address, the date and time of the request, the requested URL, the HTTP status code, the amount of data transferred and browser and operating system details (user agent). These log files are stored only temporarily.",
        pp_host2: "Purpose: delivering the site, stability and security, error analysis and defence against attacks and abuse. Legal basis: Art. 6(1)(f) GDPR (legitimate interest in secure and efficient operation). We have a data processing agreement with Render under Art. 28 GDPR. We do not use the data to track you or to build profiles.",
        pp_h_db: "4. Database and storage (Supabase)",
        pp_db_upload: "Uploaded wallpapers: if you upload a wallpaper, we store the image file, title, description and technical details (e.g. dimensions, preview images) with Supabase. Uploads are published only after review; approved uploads are visible to all visitors. Legal basis: Art. 6(1)(b) GDPR, insofar as the processing is necessary to provide the upload function you use, and Art. 6(1)(f) GDPR, insofar as we store data to secure operations, prevent abuse and enforce legal claims (e.g. after a report of unlawful content). Please upload only images you have the rights to, without recognisable people or other personal data of third parties, and remove image metadata (EXIF, e.g. location) beforehand.",
        pp_db_contact: "Contact messages: if you send a message through the contact form, we receive the name and message text you enter and, where applicable, the time of sending. The message is stored in the Supabase database solely to process and answer your inquiry. Legal basis: Art. 6(1)(b) GDPR where your inquiry concerns a contract or pre-contractual measures, otherwise Art. 6(1)(f) GDPR (legitimate interest in handling inquiries). Providing this data is voluntary. Please do not include sensitive data in your message.",
        pp_db_direct: "Approved uploaded wallpapers are loaded by your browser directly from Supabase Storage. For technical reasons Supabase therefore receives your IP address and browser details with each request. Legal basis: Art. 6(1)(f) GDPR (legitimate interest in displaying the images).",
        pp_img_api: "Search results, photo details, the Wallpaper of the Day and download notifications are requested from the Unsplash API by our own server (backend proxy), not by your browser. Your IP address, user agent and other browser metadata are therefore not passed on to the Unsplash API. Unsplash only sees our server’s requests, including the parameters needed for them (e.g. search terms or categories you use, without any link to you). Legal basis: Art. 6(1)(f) GDPR (legitimate interest in offering current photos without disclosing visitor data to the API).",
        pp_img_cdn: "The photo files themselves, however, are loaded by your browser directly from Unsplash’s image servers (possibly via content delivery providers), also when you download a photo. In this case Unsplash receives technical data such as your IP address, browser details and the time of the request, and may process it in the USA in line with its own privacy policy (unsplash.com/privacy). Legal basis: Art. 6(1)(f) GDPR (legitimate interest in displaying and providing the photos you request).",
        pp_ext: "The site links to external services (e.g. Ko-fi and Unsplash photographer profiles). These open in a new tab and receive your data only once you follow the link; their own privacy policies apply.",
        pp_rights: "Under the GDPR you have the following rights, which you can exercise using the contact details above:",
        pp_r1: "Access to your stored data (Art. 15 GDPR)",
        pp_r2: "Rectification of inaccurate data (Art. 16 GDPR)",
        pp_r4: "Restriction of processing (Art. 18 GDPR)",
        pp_r5: "Data portability (Art. 20 GDPR)",
        pp_r6: "Complaint to a data protection supervisory authority, in particular in the member state of your habitual residence, place of work or the place of the alleged infringement (Art. 77 GDPR)",
        pp_object: "Right to object (Art. 21 GDPR): you may object at any time, on grounds relating to your particular situation, to processing based on Art. 6(1)(f) GDPR. We will then stop the processing unless we can demonstrate compelling legitimate grounds that override your interests, or the processing serves the establishment, exercise or defence of legal claims.",
        // ---- optional account + privacy policy update (paste at the END of TRANSLATIONS.en) ----
        ai_nav: "AI Studio",
        ai_navShort: "AI",
        ai_title: "AI Studio",
        ai_label: "Describe your wallpaper",
        ai_ph: "A foggy valley at sunrise",
        ai_forest: "Misty Forest",
        ai_mountains: "Minimalist Mountains",
        ai_ocean: "Calm Ocean",
        ai_amoled: "Dark AMOLED",
        ai_go: "Generate",
        ai_busy: "Creating your wallpaper…",
        ai_short: "Write at least 3 characters.",
        ai_limit: "You have used today’s generations. Try again tomorrow.",
        ai_full: "AI Studio is fully booked. Try again tomorrow.",
        ai_error: "The image could not be created. Please try again.",
        ai_left: "Generations left: {n}",
        ai_open: "Open preview",
        ai_by: "Created with AI Studio",
        auth_signin: "Sign In",
        auth_signup: "Sign Up",
        auth_signout: "Sign Out",
        auth_account: "Account",
        auth_manage: "Account & sync",
        auth_title_signin: "Sign in",
        auth_title_signup: "Create account",
        auth_title_forgot: "Reset password",
        auth_title_recovery: "Choose a new password",
        auth_title_account: "Your account",
        auth_lead: "Optional: sign in to sync your favorites across devices. Browsing and downloading always stay free, without an account.",
        auth_google: "Continue with Google",
        auth_facebook: "Continue with Facebook",
        auth_x: "Continue with X",
        auth_or: "or with email",
        auth_email: "Email",
        auth_password: "Password",
        auth_new_password: "New password",
        auth_to_signup: "No account yet? Sign up",
        auth_to_signin: "Already have an account? Sign in",
        auth_forgot: "Forgot password?",
        auth_forgot_lead: "Enter your email address and we will send you a link to reset your password.",
        auth_send_link: "Send reset link",
        auth_save_pw: "Save new password",
        auth_back: "Back to sign in",
        auth_legal: "Your email is only used to sign in and sync your favorites.",
        auth_sync_on: "Favorites sync is on.",
        auth_account_hint: "Hearts you add or remove on this device are saved to your account and show up on your other devices.",
        auth_delete_h: "Delete account",
        auth_delete_text: "This permanently deletes your account, your email address and all favorites stored in the cloud. Favorites saved on this device are kept. This cannot be undone.",
        auth_delete_btn: "Delete account…",
        auth_delete_confirm: "Really delete your account? This cannot be undone.",
        auth_delete_yes: "Yes, delete permanently",
        auth_cancel: "Cancel",
        auth_deleted: "Your account has been deleted.",
        auth_welcome: "Signed in. Your favorites are now synced.",
        auth_signed_out: "You have been signed out.",
        auth_check_email: "Almost done! Check your inbox and confirm your email address to finish signing up.",
        auth_reset_sent: "If an account exists for this address, a reset link is on its way.",
        auth_pw_updated: "Your password has been updated.",
        auth_err_generic: "Something went wrong. Please try again.",
        auth_err_email: "Please enter a valid email address.",
        auth_err_pw_short: "Your password must be at least 8 characters long.",
        auth_err_credentials: "Email or password is incorrect.",
        auth_err_unconfirmed: "Please confirm your email address first (check your inbox).",
        auth_err_rate: "Too many attempts. Please wait a few minutes and try again.",
        auth_err_weak: "This password is too weak. Please choose a longer, less common one.",
        auth_err_network: "No connection. Please check your internet and try again.",
        auth_err_oauth: "Sign-in was cancelled or failed. Please try again.",
        auth_err_link: "This link is invalid or has expired. Please request a new one.",
        auth_err_sync: "Could not sync your favorites. We will retry automatically.",
        auth_err_unavailable: "Accounts are currently unavailable.",
        auth_err_delete: "Could not delete your account. Please try again or contact us.",
        pp_updated: "Last updated: December 2026",
        pp_lead: "Short version: no ads, no analytics and no tracking cookies. An account is optional and is only used to sync your favorites across your devices; browsing and downloading work without one. We only process the data described below.",
        pp_local: "To provide the functions you ask for, the site uses your browser’s local storage, session storage and cache for your favorites, your theme, language and orientation choices, a short-lived color cache and offline files (service worker). Except for the login session described in section 5, this data stays on your device and is not sent to us. If you sign in, your browser also keeps a login session token in local storage so that you stay signed in, plus a small queue of favorites changes that have not been uploaded yet. Access to this data is based on § 25 (2) no. 2 TDDDG (strictly necessary for a service you explicitly request). You can delete it at any time in your browser settings. The site’s fonts are loaded from our own server.",
        pp_db_intro: "We use Supabase Inc., USA (“Supabase”) for our database, file storage and optional user accounts. Supabase processes data on our behalf under a data processing agreement (Art. 28 GDPR).",
        pp_h_acct: "5. Optional user account (Supabase Auth)",
        pp_acct_intro: "You can use Green Wings without an account. If you want your favorites to be available on several devices, you can create an account or sign in. Browsing, searching and downloading are free and never require an account.",
        pp_acct_data: "Data we process for an account: your email address, a unique user ID, the time of sign-up and last sign-in, the sign-in method used and, for email sign-up, your password in hashed form (never in plain text). We also store your favorites in the cloud: for each wallpaper you mark as a favorite, its identifier, title, image links and credit information, linked to your user ID. Accounts and cloud favorites are stored by Supabase on our behalf (see section 4).",
        pp_acct_basis: "Purpose and legal basis: creating and operating your account and syncing your favorites between your devices (Art. 6(1)(b) GDPR, performance of the agreement for the account function you request). Technical security logs of the sign-in process (e.g. IP address and time, to prevent abuse and brute-force attacks) are processed under Art. 6(1)(f) GDPR. Providing this data is voluntary; without an account only the sync function is unavailable.",
        pp_acct_oauth: "Sign-in with Google or X: if you choose one of these providers, you are redirected to the provider’s sign-in page and log in there under its terms. The provider passes on to us your email address and the basic profile data you release (such as your name and a user ID); we never receive your password. We do not request more than is needed to sign you in and we do not post anything on your behalf. The provider processes your data as an independent controller under its own privacy policy (Google: policies.google.com/privacy, X: x.com/en/privacy) and learns that you are signing in to Green Wings. Supabase stores the profile data the provider releases (e.g. name, avatar link) in your user record; in the interface we only show your email address or its initial.",
        pp_acct_mail: "Emails: for sign-up confirmation and password reset we send you system emails through our authentication system (where applicable via an email delivery service we have engaged). We do not send newsletters or advertising.",
        pp_acct_delete: "Deleting your account: you can delete your account yourself at any time in the app (account menu, “Delete account”). Your account, your email address and all cloud favorites are then deleted. Favorites stored locally on your device stay there until you clear your browser data. You can also ask us to delete your account.",
        pp_h_img: "6. Photos from Unsplash",
        pp_h_ext: "7. External links",
        pp_h_third: "8. Transfers to third countries",
        pp_h_ret: "9. Storage period",
        pp_h_rights: "10. Your rights",
        pp_h_misc: "11. Obligation to provide data, automated decisions",
        pp_third: "Render, Supabase and Unsplash are based in the USA or use service providers in third countries, so personal data may be processed outside the EU/EEA. According to its own statements, Render Services, Inc. is certified under the EU-US Data Privacy Framework (adequacy decision, Art. 45 GDPR), and its data processing agreement additionally contains standard contractual clauses (Art. 46(2)(c) GDPR). For Supabase, including user accounts and cloud favorites, transfers to third countries are based on the European Commission’s standard contractual clauses (Implementing Decision (EU) 2021/914) in the data processing agreement. If you sign in with Google or X, these providers process your data under their own privacy policies, possibly also outside the EU/EEA. Where your browser loads photos directly from Unsplash, the connection is made at your browser’s request and Unsplash’s own privacy policy applies.",
        pp_ret: "Server log files are stored only temporarily and then deleted automatically. Contact messages are deleted once your inquiry has been dealt with and no statutory retention duties apply. Uploaded wallpapers are stored until we remove them or you ask for deletion. Account data (email address, user ID, sign-in data) and cloud favorites are stored until you delete your account and are removed when you do; technical sign-in logs are kept only for a limited period required for security.",
        pp_r3: "Erasure (Art. 17 GDPR); for your account also directly in the app via “Delete account”",
        pp_misc: "Processing server log data is technically necessary to operate the site. Entering data in the contact form, when uploading or when creating an account is voluntary; without it we cannot answer your message, provide the upload function or sync your favorites across devices. There is no automated decision-making, including profiling.",


    },

};

function loadLang() {
    try {
        const v = localStorage.getItem(LANG_KEY);
        return LANGS.includes(v) ? v : 'en';
    } catch { return 'en'; }
}
const packLoads = {};
function loadPack(code) {
    if (TRANSLATIONS[code]) return Promise.resolve(true);
    if (!packLoads[code]) {
        packLoads[code] = fetch(`/static/i18n/${code}.json?v10`)       // bump when a file changes (sw.js SHELL_ASSETS too)
            .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
            .then(pack => { TRANSLATIONS[code] = pack; return true; })
            .catch(() => { delete packLoads[code]; return false; });   // offline / missing: stay on the current language
    }
    return packLoads[code];
}

let lang = loadLang();

// t('key', { name: 'x' }) -> translated string ({name} placeholders replaced). Falls back to English, then to the key.
function t(key, vars) {
    window.GW_I18N = { t: (key, vars) => t(key, vars), get lang() { return lang; } };
    let s = (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]);
    if (s === undefined) s = TRANSLATIONS.en[key];
    if (s === undefined) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return s;

}

// Translates every [data-i18n] / [data-i18n-attr] element inside `root`.
function applyI18n(root = document) {
    root.querySelectorAll('[data-i18n]').forEach(el => {
        let vars;
        if (el.dataset.i18nVars) {
            try { vars = JSON.parse(el.dataset.i18nVars); } catch { /* ignore bad JSON */ }
        }
        el.textContent = t(el.dataset.i18n, vars);
    });
    root.querySelectorAll('[data-i18n-attr]').forEach(el => {
        el.dataset.i18nAttr.split(';').forEach(pair => {
            const [attr, key] = pair.split(':').map(s => s.trim());
            if (attr && key && I18N_ATTRS.has(attr)) el.setAttribute(attr, t(key));
        });
    });
}

/* ---------- DOM references ---------- */

const searchForm = $('#search-form');
const searchInput = $('#search-input');
const container = $('.grid-layout');
const sectionTitle = $('#section-title');
const loadMoreBtn = $('#loadMoreBtn');
const loadSentinel = $('#load-sentinel');          // invisible marker under the grid (infinite scroll)
const orientationBar = $('#orientation-filter');
const categoryBar = $('#category-pills');          // Quick Filter Pills row (above the grid)
const filterBar = $('#filter-bar');                // pills + color swatches (hidden together on Favorites)
const colorBar = $('#color-filter');               // Dominant Color swatches
const colorEmpty = $('#color-empty');              // "nothing in this color" note under the grid
const hero = $('.hero-section');
const header = $('.main-header');
const uploadDetails = $('.upload-trigger-wrapper');
const themeToggle = $('#themeToggle');
const wotdSection = $('#wotd');                    // "Wallpaper of the Day" banner (home view only)
const wotdCard = $('#wotd-card');

// Snapshot of the static cards (ENGLISH source text) so "Home" can restore them; they are translated again after restoring.
const HOME_HTML = container.innerHTML;
const MAX_EMPTY_RUNS = 3;                  // fully-duplicate / fully-filtered pages "Load more" skips automatically
const THUMB_WIDTHS = [400, 600, 800, 1200, 1600];
const THUMB_Q = 80;
// Conservative estimate of the card width at each breakpoint (it never under-estimates, so images stay sharp).
const THUMB_SIZES = '(max-width: 650px) 50vw, (max-width: 1100px) 46vw, (max-width: 1500px) 32vw, 400px';

const thumbSrcset = raw =>
    THUMB_WIDTHS.map(w => `${sizedUrl(raw, { w, q: THUMB_Q, fm: 'webp', fit: 'max' })} ${w}w`).join(', ');// card images
const MAX_SCREEN_EDGE = 3840;              // "download for my screen" never exceeds 4K
const MAX_QUERY_LENGTH = 100;              // same limit as the search input's maxlength
const UTM = { utm_source: 'green_wings', utm_medium: 'referral' };   // required by Unsplash for attribution links
// Arabic heading only: search keyword -> translation key. Keywords without an entry just show the keyword itself.
const QUERY_LABELS = {
    forests: 'nav_forests', mountains: 'nav_mountains', oceans: 'nav_oceans',
    nature: 'cat_nature', sky: 'cat_sky', water: 'cat_water',
    minimal: 'cat_minimal', night: 'cat_night', abstract: 'cat_abstract'
};

// No API key here: the server talks to Unsplash (GET /api/photos).

/* ---------- header height -> CSS variable ---------- */

function syncHeaderHeight() {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
}
syncHeaderHeight();
if ('ResizeObserver' in window) {
    new ResizeObserver(syncHeaderHeight).observe(header);
} else {
    window.addEventListener('resize', syncHeaderHeight);
}

/* ---------- toast ---------- */

const TOAST_MS = 3500;
let toastTimer = null;

function dismissToast(toast) {
    if (!toast.isConnected) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof toast.animate !== 'function') { toast.remove(); return; }
    toast.animate(
        [
            { opacity: 1, transform: 'translateX(-50%) translateY(0)' },
            { opacity: 0, transform: 'translateX(-50%) translateY(10px)' }
        ],
        { duration: 250, easing: 'ease-in', fill: 'forwards' }
    ).onfinish = () => toast.remove();
}

function showToast(message, isError = false) {
    clearTimeout(toastTimer);
    document.querySelectorAll('.toast-notification').forEach(el => el.remove());

    const toast = document.createElement('div');
    toast.className = 'toast-notification' + (isError ? ' toast-error' : '');
    toast.setAttribute('role', isError ? 'alert' : 'status');
    toast.textContent = message;
    toast.addEventListener('click', () => { clearTimeout(toastTimer); dismissToast(toast); });
    document.body.appendChild(toast);

    toastTimer = setTimeout(() => dismissToast(toast), TOAST_MS);   // fades out after 3.5 s
}

/* ---------- URL helpers (Unsplash images) ---------- */

const isUnsplashHost = u => u.hostname === 'unsplash.com' || u.hostname.endsWith('.unsplash.com');

// Adds/overrides imgix parameters (w, h, q, fm, fit ...) on an Unsplash image URL.
function sizedUrl(url, params) {
    try {
        const u = new URL(url, location.href);
        if (!isUnsplashHost(u)) return url;
        Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, String(v)));
        return u.toString();
    } catch { return url; }
}

// Stable identity of a photo. Unsplash URLs carry changing query params (ixid ...), so only the path counts.
function photoKey(url) {
    try {
        const u = new URL(url, location.href);
        if (isUnsplashHost(u)) return u.origin + u.pathname;
    } catch { /* fall through */ }
    return url;
}

// Only https links to unsplash.com, with the required UTM parameters (also blocks javascript: URLs).
function unsplashLink(url) {
    try {
        const u = new URL(url);
        if (u.protocol !== 'https:' || !isUnsplashHost(u)) return null;
        Object.entries(UTM).forEach(([k, v]) => u.searchParams.set(k, v));
        return u.toString();
    } catch { return null; }
}

// Unsplash's image CDN sets two cookies (azk, azk-ss) on image responses, which Chrome flags as third-party cookies.
// An <img> with crossorigin="anonymous" is requested WITHOUT credentials, so the browser ignores those Set-Cookie
// headers. Only Unsplash hosts get it: local /static/ files and Supabase uploads stay exactly as they were.
// Call it BEFORE img.src / img.srcset are set: changing it afterwards makes the browser load the image twice.
function isUnsplashImage(url) {
    try { return isUnsplashHost(new URL(url, location.href)); } catch { return false; }
}

function applyImageCors(img, url) {
    if (isUnsplashImage(url)) img.crossOrigin = 'anonymous';
    else img.removeAttribute('crossorigin');      // matters for #modalImg, which is re-used for every photo
}

function trackDownload(photoId, downloadLocation) {
    if (!photoId) return;
    fetch(`/api/photos/${encodeURIComponent(photoId)}/download`, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ download_location: downloadLocation || null })
    }).catch(() => {});
}

/* ---------- smart download: sized for THIS device's screen ---------- */

function deviceIsLandscape(fallback) {
    if (screen.orientation && screen.orientation.type) return screen.orientation.type.startsWith('landscape');
    if (typeof window.orientation === 'number') return Math.abs(window.orientation) === 90;   // older iOS
    return fallback;
}

function screenTarget() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    let w = Math.round(screen.width * dpr);
    let h = Math.round(screen.height * dpr);
    if (deviceIsLandscape(w > h) !== (w > h)) [w, h] = [h, w];   // make w/h follow the real device orientation
    const longEdge = Math.max(w, h);
    if (longEdge > MAX_SCREEN_EDGE) {
        const k = MAX_SCREEN_EDGE / longEdge;
        w = Math.round(w * k);
        h = Math.round(h * k);
    }
    return { w, h };
}

// Never larger than the photo itself (no upscaling), always the exact aspect ratio of the screen.
function smartSize(meta) {
    const target = screenTarget();
    let k = 1;
    if (meta.width && meta.height) k = Math.min(1, meta.width / target.w, meta.height / target.h);
    return { w: Math.max(1, Math.floor(target.w * k)), h: Math.max(1, Math.floor(target.h * k)) };
}

// FALLBACK only: asks the image server to crop to w x h. Used when the in-browser crop below is not possible.
function smartUrl(meta, size) {
    const params = { w: size.w, h: size.h, fit: 'crop', crop: 'entropy', fm: 'jpg', q: 85 };
    const f = cropFocus.get(meta.imageUrl);
    if (f && meta.width && meta.height) {
        const r = coverRect(meta.width, meta.height, size.w, size.h, f);
        Object.assign(params, {
            crop: 'focalpoint',
            'fp-x': ((r.sx + r.sw / 2) / meta.width).toFixed(4),
            'fp-y': ((r.sy + r.sh / 2) / meta.height).toFixed(4)
        });
    }
    return sizedUrl(meta.rawUrl, params);
}

/* ---- Aspect-ratio-safe crop (fixes stretched / distorted "download for my screen" images) ----
   1. Download the photo at its TRUE proportions (only `w` is sent, with fit=max: the server never crops or
      resizes one side on its own), at a size that is just big enough to cover the screen.
   2. Cut a centred window with exactly the screen's proportions out of it ("cover" crop).
   3. Draw that window 1:1 into a canvas of exactly screen size. Source window and canvas share the same
      ratio, so no pixel is ever stretched. */

// createImageBitmap needs no blob: URL, so it works under the strict CSP (img-src has no blob:),
// and it decodes off the main thread. The <img> + blob: path is only a fallback for very old browsers.
async function decodeImage(blob) {
    if ('createImageBitmap' in window) {
        try { return await createImageBitmap(blob); } catch { /* fall back below */ }
    }
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(objectUrl); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Could not decode image')); };
        img.src = objectUrl;
    });
}

// Largest centred rectangle of the source that has the destination's aspect ratio.
function coverRect(srcW, srcH, dstW, dstH, focus = { x: 0.5, y: 0.5 }) {
    const dstRatio = dstW / dstH;
    let sw, sh;
    if (srcW / srcH > dstRatio) {          // source is wider than the target: trim the sides
        sh = srcH;
        sw = srcH * dstRatio;
    } else {                               // source is taller than the target: trim top and bottom
        sw = srcW;
        sh = srcW / dstRatio;
    }
   return { sx: (srcW - sw) * focus.x, sy: (srcH - sh) * focus.y, sw, sh };
}

// Returns a JPEG Blob of exactly size.w x size.h, or null when the original size is unknown.
async function buildScreenBlob(meta, size) {
    if (!meta.width || !meta.height) return null;

    // Smallest scale that still covers the screen (never above 1 = never upscaled).
    const scale = Math.min(1, Math.max(size.w / meta.width, size.h / meta.height));
    const sourceWidth = Math.max(1, Math.ceil(meta.width * scale));
    const sourceUrl = sizedUrl(meta.rawUrl, { w: sourceWidth, fit: 'max', fm: 'jpg', q: 90 });

    const response = await fetch(sourceUrl);
    if (!response.ok) throw new Error('Source image request failed');
    const img = await decodeImage(await response.blob());   // ImageBitmap (or a detached <img> on old browsers)

    const canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        if (typeof img.close === 'function') img.close();
        throw new Error('Canvas not available');

    }

    // ImageBitmap has width/height; an <img> has naturalWidth/naturalHeight.
    const { sx, sy, sw, sh } = coverRect(img.naturalWidth || img.width, img.naturalHeight || img.height,
    size.w, size.h, cropFocus.get(meta.imageUrl));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size.w, size.h);
    if (typeof img.close === 'function') img.close();       // frees the decoded bitmap (ImageBitmap only)

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', 0.92);
    });
    canvas.width = canvas.height = 0;      // release the pixel buffer (matters on iPad / iPhone)
    return blob;
}

const lightboxWidth = () =>
    Math.max(1080, Math.min(2560, Math.round(window.innerWidth * Math.min(window.devicePixelRatio || 1, 2))));

/* ---------- blur-up placeholders ----------
   Every card shows a tiny blurred picture of the photo the moment it is created, and the sharp thumbnail
   replaces it as soon as it has loaded (an instant swap: this site has no animations).
   Two sources, neither needs an extra network request:
   - Unsplash photos: the `blur_hash` string the server forwards. decodeBlurHash() turns it into pixels
     on a 32 px canvas, which becomes a data: URL (img-src allows data:, so the strict CSP is untouched).
   - Uploaded wallpapers: `lqip`, a ~100-400 byte base64 WebP that the server made at upload time. */

const BLURHASH_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';
const BLURHASH_RE = /^[0-9A-Za-z#$%*+,\-.:;=?@[\]^_{|}~]{6,100}$/;          // same rule as the server
const LQIP_RE = /^data:image\/webp;base64,[A-Za-z0-9+/]{16,4000}={0,2}$/;      // only our own tiny WebP is ever used
const BLURHASH_WIDTH = 32;
const lqipCache = new Map();           // "hash|height" -> data URL (re-used when a photo shows up again)

function decode83(str) {
    let value = 0;
    for (const ch of str) {
        const digit = BLURHASH_CHARS.indexOf(ch);
        if (digit < 0) throw new Error('Invalid BlurHash character');
        value = value * 83 + digit;
    }
    return value;
}

const srgbToLinear = v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const linearToSrgb = v => {
    v = Math.max(0, Math.min(1, v));
    return Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255);
};
const signedSquare = v => Math.sign(v) * v * v;

// BlurHash string -> RGBA pixels (Uint8ClampedArray, width x height x 4). Throws on malformed input.
function decodeBlurHash(hash, width, height) {
    const sizeFlag = decode83(hash[0]);
    const numY = Math.floor(sizeFlag / 9) + 1;
    const numX = (sizeFlag % 9) + 1;
    if (hash.length !== 4 + 2 * numX * numY) throw new Error('Invalid BlurHash length');

    const maxAC = (decode83(hash[1]) + 1) / 166;
    const colors = [];
    for (let i = 0; i < numX * numY; i++) {
        if (i === 0) {
            const v = decode83(hash.substring(2, 6));
            colors.push([srgbToLinear(v >> 16), srgbToLinear((v >> 8) & 255), srgbToLinear(v & 255)]);
        } else {
            const v = decode83(hash.substring(4 + i * 2, 6 + i * 2));
            colors.push([
                signedSquare((Math.floor(v / 361) - 9) / 9) * maxAC,
                signedSquare(((Math.floor(v / 19) % 19) - 9) / 9) * maxAC,
                signedSquare(((v % 19) - 9) / 9) * maxAC
            ]);
        }
    }

    const cosX = Array.from({ length: width }, (_, x) => Array.from({ length: numX }, (_, i) => Math.cos(Math.PI * x * i / width)));
    const cosY = Array.from({ length: height }, (_, y) => Array.from({ length: numY }, (_, j) => Math.cos(Math.PI * y * j / height)));
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0;
            for (let j = 0; j < numY; j++) {
                for (let i = 0; i < numX; i++) {
                    const basis = cosX[x][i] * cosY[y][j];
                    const c = colors[i + j * numX];
                    r += c[0] * basis;
                    g += c[1] * basis;
                    b += c[2] * basis;
                }
            }
            const p = 4 * (x + y * width);
            pixels[p] = linearToSrgb(r);
            pixels[p + 1] = linearToSrgb(g);
            pixels[p + 2] = linearToSrgb(b);
            pixels[p + 3] = 255;
        }
    }
    return pixels;
}

// BlurHash -> data: URL (or '' when anything is wrong, in which case the card just keeps its plain colour).
// The canvas gets the photo's own proportions, so the "cover" crop of the real image and of the placeholder match.
function blurHashToUrl(hash, photoWidth, photoHeight) {
    if (typeof hash !== 'string' || !BLURHASH_RE.test(hash)) return '';
    const h = photoWidth && photoHeight
        ? Math.max(8, Math.min(64, Math.round(BLURHASH_WIDTH * photoHeight / photoWidth)))
        : 20;
    const key = hash + '|' + h;
    if (lqipCache.has(key)) return lqipCache.get(key);

    let url = '';
    try {
        const canvas = document.createElement('canvas');
        canvas.width = BLURHASH_WIDTH;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.putImageData(new ImageData(decodeBlurHash(hash, BLURHASH_WIDTH, h), BLURHASH_WIDTH, h), 0, 0);
            url = canvas.toDataURL('image/png');
        }
        canvas.width = canvas.height = 0;
    } catch { url = ''; }

    if (lqipCache.size > 400) lqipCache.delete(lqipCache.keys().next().value);   // bounded memory
    lqipCache.set(key, url);
    return url;
}

// The placeholder image (a data: URL) for one wallpaper, or '' when it has none.
function placeholderFor(meta) {
    if (typeof meta.lqip === 'string' && LQIP_RE.test(meta.lqip)) return meta.lqip;
    return meta.blurHash ? blurHashToUrl(meta.blurHash, meta.width, meta.height) : '';
}

// Removes the placeholder as soon as the sharp image is decoded and ready to paint (no fade: instant swap).
function revealWhenLoaded(img, placeholder) {
    if (!placeholder) return;
    const done = () => placeholder.remove();
    const reveal = () => {
        if (typeof img.decode === 'function') img.decode().then(done, done);
        else done();
    };
    if (img.complete && img.naturalWidth) reveal();                    // already cached
    else img.addEventListener('load', reveal, { once: true });         // on error the blurred picture simply stays
}

/* ---------- state + orientation ---------- */

const ORIENTATIONS = ['any', 'landscape', 'portrait'];
const ORIENTATION_KEY = 'greenWingsOrientation';

function loadOrientation() {
    try {
        const v = localStorage.getItem(ORIENTATION_KEY);
        return ORIENTATIONS.includes(v) ? v : 'any';
    } catch { return 'any'; }
}

const wallpaperRegistry = new Map();   // imageUrl -> metadata (favorites, smart download)
let currentView = 'home';              // 'home' | 'search' | 'favorites'
let latestRequest = 0;                 // ignores out-of-date responses
let currentQuery = '';                 // what the visitor typed (shown in the heading / URL)
let currentApiQuery = '';              // English keyword actually sent to /api/photos (also reused for "Load more")
let nextCursor = null;                 // opaque cursor for the next page of results (null = no more)
let loadingMore = false;               // a "next page" request is running (infinite scroll never overlaps them)
let autoPaused = false;                // an automatic load failed / found nothing new: only the button loads more
let sentinelObserver = null;           // IntersectionObserver on #load-sentinel (null = unsupported: button only)
let orientation = loadOrientation();   // 'any' | 'landscape' | 'portrait'
let uploadedWallpapers = [];
let detailPhotoId = null;// Unsplash id of the photo open in the viewer (null = none / not shareable)
let featuredMeta = null;               // Wallpaper of the Day (same meta objects as the grid cards)
let featuredDay = '';                  // UTC date the server said it belongs to
let featuredFailed = false;            // first load failed: the banner stays hidden
const PHOTO_ID_RE = /^[A-Za-z0-9_-]{6,32}$/;   // same rule as the server

function paintOrientation() {
    syncFilters();
    if (!orientationBar) return;
    orientationBar.querySelectorAll('button[data-orientation]').forEach(b => {
        const on = b.dataset.orientation === orientation;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
    });
}

function storeOrientation() {
    try { localStorage.setItem(ORIENTATION_KEY, orientation); } catch { /* storage unavailable */ }
}

// Tall cards while the Portrait filter is active on search results (see .grid-layout.is-portrait in the CSS).
function paintGridShape() {
    const filterable = currentView === 'search' || currentView === 'home';
    container.classList.toggle('is-portrait', filterable && orientation === 'portrait');
}
// Safety net on top of the &orientation= request parameter: even if the server does not forward it to
// Unsplash, only photos that really are vertical / horizontal are shown. Items without a size are kept.
function matchesOrientation(item) {
    if (orientation === 'any' || !item || !item.width || !item.height) return true;
    return orientation === 'portrait' ? item.height > item.width : item.width > item.height;
}

/* ---------- URL <-> state (?q=forest&o=portrait, ?view=favorites, &photo=ID) ---------- */

// Collapses extra spaces/tabs/newlines, trims, lower-cases and caps the length.
// Used for typed searches AND for ?q= links, so both behave the same.
function cleanSearchTerm(raw) {
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH).toLowerCase();
}

/* =====================================================================
   Multilingual search keyword mapping (en, ar, de, es, fr, nl)
   - runs in the browser, no network calls, no paid API
   - "Wald" (de) and "forest" (en) both become the API query "forest", so they share one server cache entry
   - de / es / fr / nl words and phrases are translated; English and unknown words stay untouched
   - Arabic words are skipped here and handed to gwwLegacyArabicToEnglish() (see below)
   ===================================================================== */

const GWW_LANG_ORDER = ['de', 'es', 'fr', 'nl'];
const GWW_MAX_PHRASE_WORDS = 3;
const GWW_ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

// ---- Arabic -> English: exact port of to_english_query() in main.py (same entries, same rules) ----
const GWW_AR_SERVER_RE = /[\u0600-\u06FF]/;              // same range as ARABIC_RE in main.py
const GWW_AR_MARKS_RE = /[\u0640\u064B-\u065F\u0670]/g;  // tatweel + diacritics (_AR_MARKS in main.py)

function gwwArNormalize(word) {
    return String(word)
        .replace(GWW_AR_MARKS_RE, '')
        .replace(/\u0623/g, '\u0627')    // أ -> ا
        .replace(/\u0625/g, '\u0627')    // إ -> ا
        .replace(/\u0622/g, '\u0627')    // آ -> ا
        .replace(/\u0649/g, '\u064A')    // ى -> ي
        .replace(/\u0629/g, '\u0647');   // ة -> ه
}

// Copied 1:1 from _AR_TO_EN_RAW in main.py. Keys are normalized when the lookup map is built below.
const GWW_AR_TO_EN_RAW = {
    "غابة": "forest", "غابات": "forest", "شجرة": "tree", "أشجار": "trees", "اشجار": "trees",
    "جبل": "mountain", "جبال": "mountains", "قمة": "peak", "وادي": "valley", "تلال": "hills",
    "بحر": "sea", "محيط": "ocean", "محيطات": "ocean", "شاطئ": "beach", "موج": "waves", "أمواج": "waves",
    "بحيرة": "lake", "نهر": "river", "شلال": "waterfall", "جزيرة": "island",
    "غروب": "sunset", "شروق": "sunrise", "سماء": "sky", "غيوم": "clouds", "نجوم": "stars",
    "قمر": "moon", "ثلج": "snow", "مطر": "rain", "ضباب": "fog", "صحراء": "desert", "كثبان": "dunes",
    "زهور": "flowers", "زهرة": "flower", "ورد": "flowers", "طبيعة": "nature",
    "خريف": "autumn", "شتاء": "winter", "ربيع": "spring", "صيف": "summer"
};

const GWW_AR_TO_EN = new Map(
    Object.keys(GWW_AR_TO_EN_RAW).map(function (key) { return [gwwArNormalize(key), GWW_AR_TO_EN_RAW[key]]; })
);

// Latin words pass through; known Arabic words are translated (also without the "ال" prefix);
// unknown Arabic words are dropped, exactly like the server does.
function gwwLegacyArabicToEnglish(text) {
    const out = [];
    String(text == null ? '' : text).split(/\s+/).filter(Boolean).forEach(function (word) {
        if (!GWW_AR_SERVER_RE.test(word)) {
            out.push(word);
            return;
        }
        const n = gwwArNormalize(word);
        const base = n.startsWith('\u0627\u0644') && n.length > 3 ? n.slice(2) : n;   // strip "ال" ("the")
        const hit = GWW_AR_TO_EN.get(n) || GWW_AR_TO_EN.get(base);
        if (hit) out.push(hit);
    });
    return out.join(' ');
}

// English search term -> native words per language. Write them naturally (accents, umlauts); they are folded automatically.
const GWW_TERM_DICTIONARY = {
  forest:   { de: ['Wald', 'Wälder', 'Forst'], es: ['bosque', 'bosques'], fr: ['forêt', 'forêts', 'bois'], nl: ['bos', 'bossen', 'woud'] },
  mountain: { de: ['Berg', 'Berge', 'Gebirge'], es: ['montaña', 'montañas', 'monte', 'montes'], fr: ['montagne', 'montagnes'], nl: ['berg', 'bergen', 'gebergte'] },
  ocean:    { de: ['Ozean', 'Ozeane', 'Meer', 'Meere'], es: ['océano', 'océanos', 'mar', 'mares'], fr: ['océan', 'océans', 'mer', 'mers'], nl: ['oceaan', 'oceanen', 'zee', 'zeeën'] },
  lake:     { de: ['See', 'Seen'], es: ['lago', 'lagos'], fr: ['lac', 'lacs'], nl: ['meer', 'meren'] },
  sunset:   { de: ['Sonnenuntergang', 'Sonnenuntergänge', 'Abendrot'], es: ['atardecer', 'atardeceres', 'ocaso', 'puesta de sol', 'puesta del sol'], fr: ['coucher de soleil', 'couchers de soleil'], nl: ['zonsondergang', 'zonsondergangen'] },
  sunrise:  { de: ['Sonnenaufgang', 'Sonnenaufgänge', 'Morgenrot'], es: ['amanecer', 'amaneceres', 'alba', 'salida del sol', 'salida de sol'], fr: ['lever de soleil', 'levers de soleil', 'aube'], nl: ['zonsopgang', 'zonsopgangen'] },
  night:    { de: ['Nacht', 'Nächte', 'nachts'], es: ['noche', 'noches', 'nocturno', 'nocturna'], fr: ['nuit', 'nuits', 'nocturne'], nl: ['nacht', 'nachten', 'nachtelijk'] },
  stars:    { de: ['Sterne', 'Stern', 'Sternen'], es: ['estrellas', 'estrella'], fr: ['étoiles', 'étoile'], nl: ['sterren', 'ster'] },
  'starry sky': { de: ['Sternenhimmel'], es: ['cielo estrellado'], fr: ['ciel étoilé'], nl: ['sterrenhemel'] },
  snow:     { de: ['Schnee', 'verschneit'], es: ['nieve', 'nevado', 'nevada'], fr: ['neige', 'neigeux', 'enneigé', 'enneigée'], nl: ['sneeuw', 'besneeuwd'] },
  winter:   { de: ['Winter'], es: ['invierno'], fr: ['hiver'], nl: ['winter'] },
  autumn:   { de: ['Herbst'], es: ['otoño'], fr: ['automne', 'automnal'], nl: ['herfst'] },
  spring:   { de: ['Frühling', 'Frühjahr'], es: ['primavera'], fr: ['printemps'], nl: ['lente', 'voorjaar'] },
  summer:   { de: ['Sommer'], es: ['verano'], fr: ['été'], nl: ['zomer'] },
  desert:   { de: ['Wüste', 'Wüsten'], es: ['desierto', 'desiertos'], fr: ['désert', 'déserts'], nl: ['woestijn', 'woestijnen'] },
  waterfall:{ de: ['Wasserfall', 'Wasserfälle'], es: ['cascada', 'cascadas', 'catarata', 'cataratas'], fr: ['cascade', 'cascades', "chute d'eau", "chutes d'eau"], nl: ['waterval', 'watervallen'] },
  rain:     { de: ['Regen', 'regnerisch'], es: ['lluvia', 'lluvias', 'lluvioso'], fr: ['pluie', 'pluies', 'pluvieux'], nl: ['regen', 'regenachtig'] },
  fog:      { de: ['Nebel', 'neblig'], es: ['niebla', 'neblina'], fr: ['brouillard', 'brume'], nl: ['nevel', 'mistig'] },
  clouds:   { de: ['Wolken', 'Wolke', 'bewölkt'], es: ['nubes', 'nube', 'nublado'], fr: ['nuages', 'nuage', 'nuageux'], nl: ['wolken', 'wolk', 'bewolkt'] },
  flowers:  { de: ['Blumen', 'Blume', 'Blüten', 'Blüte'], es: ['flores', 'flor'], fr: ['fleurs', 'fleur'], nl: ['bloemen', 'bloem'] },
  dark:     { de: ['dunkel', 'finster'], es: ['oscuro', 'oscura', 'oscuros', 'oscuras'], fr: ['sombre', 'sombres', 'foncé', 'foncée'], nl: ['donker', 'duister'] },
  minimal:  { de: ['minimalistisch', 'Minimalismus'], es: ['minimalista', 'minimalismo'], fr: ['minimaliste', 'minimalisme'], nl: ['minimalistisch', 'minimalisme'] },
  green:    { de: ['grün', 'grüne', 'grünes'], es: ['verde', 'verdes'], fr: ['vert', 'verte', 'verts', 'vertes'], nl: ['groen', 'groene'] },
  blue:     { de: ['blau', 'blaue', 'blaues'], es: ['azul', 'azules'], fr: ['bleu', 'bleue', 'bleus', 'bleues'], nl: ['blauw', 'blauwe'] },
  aesthetic:{ de: ['ästhetisch', 'Ästhetik'], es: ['estético', 'estética', 'estéticos', 'estéticas'], fr: ['esthétique', 'esthétiques'], nl: ['esthetisch', 'estetisch'] },
  sun:      { de: ['Sonne'], es: ['sol'], fr: ['soleil'], nl: ['zon'] },
  moon:     { de: ['Mond'], es: ['luna'], fr: ['lune'], nl: ['maan'] },
  sky:      { de: ['Himmel'], es: ['cielo'], fr: ['ciel'], nl: ['lucht', 'hemel'] },
  beach:    { de: ['Strand'], es: ['playa', 'playas'], fr: ['plage', 'plages'], nl: ['strand'] },
  river:    { de: ['Fluss'], es: ['río', 'ríos'], fr: ['rivière', 'rivières', 'fleuve'], nl: ['rivier', 'rivieren'] },
  tree:     { de: ['Baum', 'Bäume'], es: ['árbol', 'árboles'], fr: ['arbre', 'arbres'], nl: ['boom', 'bomen'] },
  leaves:   { de: ['Blätter', 'Blatt'], es: ['hojas', 'hoja'], fr: ['feuilles', 'feuille'], nl: ['bladeren', 'blad'] },
  black:    { de: ['schwarz'], es: ['negro', 'negra'], fr: ['noir', 'noire'], nl: ['zwart'] },
  white:    { de: ['weiß'], es: ['blanco', 'blanca'], fr: ['blanc', 'blanche'], nl: ['wit'] }
};

// Folded "lang:word" keys that are also English words or well-known names. They are translated ONLY when the
// UI language matches, so an English visitor typing "see", "Nevada", "Rio" or "Bergen" is never rewritten.
const GWW_ENGLISH_COLLISIONS = new Set([
  'de:see', 'de:seen', 'de:stern', 'de:strand',
  'nl:strand', 'nl:boom', 'nl:wit', 'nl:bergen',
  'fr:noir', 'fr:blanc',
  'es:mar', 'es:sol', 'es:luna', 'es:rio', 'es:monte', 'es:nevada'
]);

function gwwStripToAscii(text) {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/['’´`ʼ]/g, '')
        .replace(/[^a-z0-9\s]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// German convention: ä/ö/ü -> ae/oe/ue, ß -> ss (so "Wälder" and "Waelder" match).
function gwwFoldGerman(text) {
    return gwwStripToAscii(
        String(text).normalize('NFC').toLowerCase()
            .replace(/ß/g, 'ss')
            .replace(/ä/g, 'ae')
            .replace(/ö/g, 'oe')
            .replace(/ü/g, 'ue')
            .replace(/æ/g, 'ae')
            .replace(/œ/g, 'oe')
    );
}

// Plain fold: ä/ö/ü -> a/o/u (people typing "Wuste"), ñ -> n, é -> e, ç -> c ...
function gwwFoldPlain(text) {
    return gwwStripToAscii(
        String(text).normalize('NFC').toLowerCase()
            .replace(/ß/g, 'ss')
            .replace(/æ/g, 'ae')
            .replace(/œ/g, 'oe')
    );
}

// Built once at load: folded key -> [{ lang, en, ambiguous }]
const GWW_INDEX = (function gwwBuildIndex() {
    const index = new Map();
    Object.keys(GWW_TERM_DICTIONARY).forEach(function (en) {
        GWW_LANG_ORDER.forEach(function (code) {
            (GWW_TERM_DICTIONARY[en][code] || []).forEach(function (term) {
                const germanKey = gwwFoldGerman(term);
                const plainKey = gwwFoldPlain(term);
                const ambiguous = GWW_ENGLISH_COLLISIONS.has(code + ':' + germanKey);
                [germanKey, plainKey].forEach(function (key) {
                    if (!key) return;
                    if (!index.has(key)) index.set(key, []);
                    const list = index.get(key);
                    if (!list.some(function (e) { return e.lang === code && e.en === en; })) {
                        list.push({ lang: code, en: en, ambiguous: ambiguous });
                    }
                });
            });
        });
    });
    return index;
})();

// English term for one word or phrase, or null if unknown.
function gwwLookupPhrase(phrase, uiLang) {
    const candidates = [gwwFoldGerman(phrase), gwwFoldPlain(phrase)];
    for (let i = 0; i < candidates.length; i++) {
        const key = candidates[i];
        if (!key) continue;
        const entries = GWW_INDEX.get(key);
        if (!entries) continue;
        const usable = entries.filter(function (e) { return !e.ambiguous || e.lang === uiLang; });
        if (!usable.length) continue;
        const preferred = usable.find(function (e) { return e.lang === uiLang; });
        if (preferred) return preferred.en;
        usable.sort(function (a, b) { return GWW_LANG_ORDER.indexOf(a.lang) - GWW_LANG_ORDER.indexOf(b.lang); });
        return usable[0].en;
    }
    return null;
}

// raw query -> English API query. Trims, lower-cases, translates longest phrase first, then word by word.
function gwwTranslateSearchQuery(rawQuery, uiLang, legacyTranslate) {
    const cleaned = String(rawQuery == null ? '' : rawQuery).normalize('NFC').replace(/\s+/g, ' ').trim();
    if (!cleaned) return '';

    const tokens = cleaned.split(' ');
    const output = [];
    let i = 0;

    while (i < tokens.length) {
        let translated = null;
        let used = 1;

        if (!GWW_ARABIC_RE.test(tokens[i])) {
            const maxN = Math.min(GWW_MAX_PHRASE_WORDS, tokens.length - i);
            for (let n = maxN; n >= 1; n--) {
                const slice = tokens.slice(i, i + n);
                if (slice.some(function (tk) { return GWW_ARABIC_RE.test(tk); })) continue;
                const hit = gwwLookupPhrase(slice.join(' '), uiLang);
                if (hit) { translated = hit; used = n; break; }
            }
        }

        output.push(translated !== null ? translated : tokens[i]);
        i += used;
    }

    let result = output.join(' ');
    if (GWW_ARABIC_RE.test(result) && typeof legacyTranslate === 'function') {
        result = legacyTranslate(result);
    }

    const words = String(result).replace(/\s+/g, ' ').trim().toLowerCase().split(' ');
    return words.filter(function (w, idx) { return idx === 0 || w !== words[idx - 1]; })   // "wald bosque" -> "forest"
        .join(' ')
        .slice(0, MAX_QUERY_LENGTH);
}

// What the rest of the app calls. Uses the current UI language (`lang`).
function translateSearchQuery(raw) {
    return gwwTranslateSearchQuery(raw, lang, gwwLegacyArabicToEnglish);
}

// Optional: run gwwSelfTest() in the browser console.
function gwwSelfTest() {
    const cases = [
        ['Wald', 'de', 'forest'],
        ['  WÄLDER  ', 'de', 'forest'],
        ['Waelder im Herbst', 'de', 'forest im autumn'],
        ['Wuste', 'de', 'desert'],
        ['Wüste bei Nacht', 'de', 'desert bei night'],
        ['Sonnenuntergang am Strand', 'de', 'sunset am beach'],
        ['weiß', 'de', 'white'],
        ['puesta de sol', 'es', 'sunset'],
        ['montaña nevada', 'es', 'mountain snow'],
        ['otoño', 'es', 'autumn'],
        ['forêt noire', 'fr', 'forest black'],
        ["chute d'eau", 'fr', 'waterfall'],
        ['coucher de soleil', 'fr', 'sunset'],
        ['été', 'fr', 'summer'],
        ['Meer', 'de', 'ocean'],
        ['meer', 'nl', 'lake'],
        ['zonsondergang boven zee', 'nl', 'sunset boven ocean'],
        ['forest', 'en', 'forest'],
        ['see', 'en', 'see'],
        ['Nevada', 'en', 'nevada'],
        ['Rio de Janeiro', 'en', 'rio de janeiro']
    ];
    cases.forEach(function (c) {
        const got = gwwTranslateSearchQuery(c[0], c[1], null);
        console.assert(got === c[2], 'FAIL "' + c[0] + '" (' + c[1] + ') -> "' + got + '", expected "' + c[2] + '"');
    });
    console.log('gwwSelfTest finished');
}

// Contact: close the menu and scroll to the form (scrollIntoView avoids a #hash change that would trigger popstate).
$('#menuContact').addEventListener('click', e => {
    e.preventDefault();
    if (uploadDetails) uploadDetails.open = false;
    $('#contact').scrollIntoView({ block: 'start' });
});

// When the menu closes, collapse the upload form inside it so it opens tidy next time.
if (uploadDetails) {
    uploadDetails.addEventListener('toggle', () => {
        const inner = uploadDetails.querySelector('.menu-upload');
        if (!uploadDetails.open && inner) inner.open = false;
    });
}

function readUrlState() {
    const p = new URLSearchParams(location.search);
    const o = p.get('o');
    const photo = p.get('photo');
    return {
        q: cleanSearchTerm(p.get('q')),
        o: ORIENTATIONS.includes(o) ? o : null,
        view: p.get('view'),
        photo: photo && PHOTO_ID_RE.test(photo) ? photo : null
    };
}

function currentUrl() {
    const p = new URLSearchParams();
    if (currentView === 'search' && currentQuery) {
        p.set('q', currentQuery);
        if (orientation !== 'any') p.set('o', orientation);
    } else if (currentView === 'favorites') {
        p.set('view', 'favorites');
    }
    if (detailPhotoId) p.set('photo', detailPhotoId);
    const s = p.toString();
    return location.pathname + (s ? '?' + s : '');
}

// mode: 'push' (new history entry), 'replace' (same entry) or null (URL already correct, e.g. back button)
function syncUrl(mode) {
    if (!mode) return;
    const url = currentUrl();
    if (url === location.pathname + location.search) return;
    history[mode === 'push' ? 'pushState' : 'replaceState']({}, '', url);
}

// True when the URL describes the view that is already on screen (only the photo viewer changed).
// This stops Back / Forward from re-rendering the grid (which would reshuffle the home mix and lose the scroll position).
function sameView({ q, o, view }) {
    const target = q ? 'search' : view === 'favorites' ? 'favorites' : 'home';
    if (target !== currentView) return false;
    return target !== 'search' || (q === currentQuery && (!o || o === orientation));
}

function applyUrlState(initial = false) {
    const state = readUrlState();
    const { q, o, view, photo } = state;

    // After a reload, history.state survives; forget it so "Close" takes the direct-link path.
    if (initial && history.state && history.state.lb) history.replaceState(null, '', location.href);

    if (initial || !sameView(state)) {
        if (o) { orientation = o; paintOrientation(); }
        if (q) {
            searchInput.value = q;
            fetchWallpapers(q, { historyMode: null });
        } else if (view === 'favorites') {
            showFavoritesPage(null);
        } else if (!initial) {
            showHome(null);
        }
    }
    syncDetailFromUrl(photo);
}

window.addEventListener('popstate', () => applyUrlState());

$('#logo-link').addEventListener('click', e => {
    // Let "open in new tab" shortcuts and middle-clicks use the real link.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (uploadDetails) uploadDetails.open = false;
    showHome('push', { fresh: true });   // the logo always gives a new shuffle
});

/* ---------- views ---------- */
const HOME_COUNT = 12;
const HOME_ORIENTATION = 'landscape';   // 'portrait' if you'd rather lead with phone wallpapers


/* ---------- view snapshots (memory only) ----------
   Leaving Home / a results page keeps its card elements, scroll position and next-page cursor in this Map;
   coming back puts them straight back (no request, no reshuffle). Favorites keeps only its scroll position,
   because it is rebuilt from the favorites list. Nothing is written to localStorage / sessionStorage.
   Cleared whenever orientation, color filter or language changes (see clearSnapshots() calls). */

const SNAP_MAX = 5;                    // views kept at once, oldest dropped first
const SNAP_MAX_CARDS = 500;            // cards kept across all snapshots, so memory stays light on phones
const SNAP_TTL = 30 * 60 * 1000;       // a snapshot older than 30 minutes is not restored
const viewSnapshots = new Map();       // key -> snapshot; insertion order = age
let renderedOrientation = null;        // orientation the cards in the grid were fetched for
let homeMixLoaded = false;             // Home shows the random mix, not only the 3 static cards

const viewKey = () => (currentView === 'search' ? 'search:' + currentQuery : currentView);

function clearSnapshots() { viewSnapshots.clear(); }
function dropSnapshot(key) { viewSnapshots.delete(key); }

function trimSnapshots() {
    const cards = () => {
        let n = 0;
        viewSnapshots.forEach(s => { n += s.nodes ? s.nodes.length : 0; });
        return n;
    };
    while (viewSnapshots.size > SNAP_MAX || cards() > SNAP_MAX_CARDS) {
        viewSnapshots.delete(viewSnapshots.keys().next().value);
    }
}

// Is the grid on screen worth keeping? Not while skeletons / an error / "no results" are showing (no .card),
// not for Home before its mix has arrived, not if it was fetched for another orientation, not if it is huge.
function canKeepGrid() {
    if (renderedOrientation !== orientation) return false;
    if (currentView === 'home' && !homeMixLoaded) return false;
    return !!container.querySelector('.card') && container.children.length <= SNAP_MAX_CARDS;
}

// Call BEFORE the grid is replaced, while scrollY is still the position the person left at.
// Same key = a refresh of the view we are on (orientation change, retry, language): nothing to keep.
function rememberView(nextKey) {
    const key = viewKey();
    if (key === nextKey) return;
    let entry = null;
    if (key === 'favorites') {
        entry = { nodes: null, scrollY: window.scrollY, at: Date.now(), orientation };
    } else if (canKeepGrid()) {
        entry = {
            nodes: Array.from(container.children),
            scrollY: window.scrollY,
            at: Date.now(),
            orientation,
            query: currentQuery,
            apiQuery: currentApiQuery,
            cursor: nextCursor,
            paused: autoPaused
        };
    }
    viewSnapshots.delete(key);                      // re-inserting moves it to "newest"
    if (entry) { viewSnapshots.set(key, entry); trimSnapshots(); }
}

// Home / results: put the kept cards back. Returns false when there is nothing usable (the caller then loads normally).
function restoreView(key, historyMode) {
    if (viewKey() === key) return false;
    const snap = viewSnapshots.get(key);
    if (!snap || !snap.nodes) return false;
    viewSnapshots.delete(key);                      // the live grid owns these nodes again
    if (snap.orientation !== orientation || Date.now() - snap.at > SNAP_TTL) return false;

    latestRequest++;                                // cancels any request still in flight
    renderedOrientation = snap.orientation;
    container.replaceChildren(...snap.nodes);

    if (key === 'home') {
        homeMixLoaded = true;
        searchInput.value = '';
        setView('home', 'home');
        syncUrl(historyMode);
        renderUploaded();                           // an upload that finished loading while we were away
    } else {
        currentQuery = snap.query;
        currentApiQuery = snap.apiQuery;
        nextCursor = snap.cursor;
        autoPaused = snap.paused;
        setView('search', snap.query);
        syncUrl(historyMode);
        syncLoadMore();
        watchSentinel();                            // sentinel still near the viewport? the next page loads
    }

    container.querySelectorAll('.card').forEach(card => card.classList.add('is-restored'));   // see the CSS
    updateFavoriteButtons();                        // hearts may have changed while the cards were away
    window.scrollTo({ top: snap.scrollY });         // same task as the DOM change, so the sentinel sees the final position
    return true;
}

// Favorites: the list is rebuilt by the caller; this only puts the scroll position back (or goes to the top).
function restoreFavoritesScroll() {
    const snap = viewSnapshots.get('favorites');
    viewSnapshots.delete('favorites');
    if (snap && Date.now() - snap.at <= SNAP_TTL) {
        container.querySelectorAll('.card').forEach(card => card.classList.add('is-restored'));
        window.scrollTo({ top: snap.scrollY });
    } else {
        window.scrollTo({ top: 0 });
    }
}
// Swaps the 3 static cards for a random mix. If anything fails, the static cards simply stay.
async function loadHomeMix({ showLoading = false } = {}) {
    const requestId = ++latestRequest;
    homeMixLoaded = false;
    if (showLoading) showMessage(t('loading'), null, 'loading');

    let results = [];
    try {
        let url = `/api/random?count=${HOME_COUNT}`;
        if (orientation !== 'any') url += `&orientation=${orientation}`;
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            results = (Array.isArray(data.results) ? data.results : []).filter(matchesOrientation);
        }
    } catch (error) {
        console.error('Random mix failed:', error);
    }

    if (requestId !== latestRequest || currentView !== 'home') return;   // a newer action took over

    if (results.length) {
       displayWallpapers(results);
        homeMixLoaded = true;
        renderUploaded();
    } else if (showLoading) {                  // failed after we cleared the grid: bring the static cards back
        container.innerHTML = HOME_HTML;
        applyI18n(container);
        initStaticCards();
        renderUploaded();
        updateFavoriteButtons();
    }
}

// Section heading + browser tab title for the current view, in the current language.
function paintTitles() {
    let title = t('section_latest');
    let docTitle = t('doc_title');

    if (currentView === 'search') {
        const key = QUERY_LABELS[currentQuery];
        const shown = lang !== 'en' && key ? t(key) : currentQuery;
        title = t('results_for', { q: '\u2068' + shown + '\u2069' });   // isolates keep Latin keywords tidy in RTL
        docTitle = `${shown} – ${t('doc_title')}`;
    } else if (currentView === 'favorites') {
        title = t('section_favorites');
        docTitle = `${t('nav_favorites')} – ${t('doc_title')}`;
    }

    sectionTitle.textContent = title;
    document.title = docTitle;
}

function setView(view, navKey) {
    currentView = view;
    paintTitles();
    paintGridShape();
    hero.style.display = view === 'home' ? '' : 'none';
    if (orientationBar) orientationBar.hidden = view !== 'search' && view !== 'home';
    if (categoryBar) categoryBar.hidden = view !== 'search' && view !== 'home';   // pills: home + results only
    paintCategories();                                 // highlight the pill that matches this view / query
    if (filterBar) filterBar.hidden = view !== 'search' && view !== 'home';       // pills + color swatches: home + results only
    paintColors();                                     // highlight the active color swatch
    applyColorFilter();                                // re-evaluate for the new view (the color filter is ignored on Favorites)
    syncFeaturedVisibility();                          // NEW: the banner belongs to the home view only
    if (view !== 'search') {               // leaving the results: forget the cursor and stop watching the sentinel
        nextCursor = null;
        loadMoreBtn.hidden = true;
        watchSentinel();
    }

    document.querySelectorAll('.nav-links a').forEach(a => {
        const on = a.dataset.nav === navKey;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    });
}

function showHome(historyMode = 'push') {
    latestRequest++;                   // cancel any search still in flight
    searchInput.value = '';            // Home = no active search, so the box is cleared
    container.innerHTML = HOME_HTML;   // static, trusted markup (English source text)
    applyI18n(container);              // ...translated to the current language
    initStaticCards();
    setView('home', 'home');
    syncUrl(historyMode);
    renderUploaded();
    updateFavoriteButtons();
    window.scrollTo({ top: 0 });
    loadHomeMix();
}

function showFavoritesPage(historyMode = 'push') {
    const arriving = viewKey() !== 'favorites';               // false for re-renders (heart toggle, language, sync)
    rememberView('favorites');
    renderFavoritesPage(historyMode);
    if (arriving) restoreFavoritesScroll();                   // back where you were in the list (or the top)
}

function renderFavoritesPage(historyMode) {
    latestRequest++;                   // cancel any search still in flight
    setView('favorites', 'favorites');
    syncUrl(historyMode);
    displayWallpapers(favorites, { heading: 'empty_fav_h', text: 'empty_fav_t' });
}

/* ---------- messages / errors ----------
   Colours come from CSS variables (var(--text), var(--error)) so these messages stay readable
   in BOTH themes and follow a theme switch automatically.
   `key` (optional) is a translation key: the message then carries data-i18n, so it is
   re-translated if the language is switched while it is on screen. */

/* ---------- skeleton placeholders (static blocks, no shimmer) ----------
   Shown instead of the "Loading..." text while a fresh page of results / the home mix is fetched.
   They deliberately do NOT use the .card class: the colour filter, the lightbox list, the "fresh render"
   check in displayWallpapers() and the .color-empty rule all count .card elements. */

const SKELETON_MIN = 4;
const SKELETON_MAX = 12;
const EAGER_MAX = 6;                   // most images that may load eagerly (the first row)

// Estimated number of grid columns (same breakpoints as .grid-layout in the CSS).
function gridColumns() {
    const width = container.clientWidth || window.innerWidth;
    const min = container.classList.contains('is-portrait') ? 260 : 300;
    const gap = 28;
    return Math.max(1, Math.min(5, Math.floor((width + gap) / (min + gap))));
}

const aboveFoldCount = () => Math.min(EAGER_MAX, Math.max(2, gridColumns()));
const skeletonCount = () => Math.min(SKELETON_MAX, Math.max(SKELETON_MIN, gridColumns() * 2));

function buildSkeletonCard() {
    const card = document.createElement('div');
    card.className = 'skeleton-card';
    card.setAttribute('aria-hidden', 'true');

    const media = document.createElement('div');
    media.className = 'skeleton-media';

    const info = document.createElement('div');
    info.className = 'skeleton-info';
    const title = document.createElement('div');
    title.className = 'skeleton-line is-title';
    const sub = document.createElement('div');
    sub.className = 'skeleton-line is-sub';
    info.append(title, sub);

    card.append(media, info);
    return card;
}

function renderSkeletons() {
    container.replaceChildren();
    const fragment = document.createDocumentFragment();

    // Screen readers still hear "Loading..." (the grid is aria-live). data-i18n keeps it translated.
    const status = document.createElement('p');
    status.className = 'sr-only';
    status.dataset.i18n = 'loading';
    status.textContent = t('loading');
    fragment.append(status);

    const count = skeletonCount();
    for (let i = 0; i < count; i++) fragment.append(buildSkeletonCard());
    container.appendChild(fragment);
}

function showMessage(text, color, key) {
    if (key === 'loading') {               // loading state = skeleton blocks instead of a text line
        renderSkeletons();
        return;
    }
    container.innerHTML = '';
    const p = document.createElement('p');
    p.style.cssText = `text-align:center;color:${color || 'var(--text)'};width:100%;grid-column:1/-1;`;
    if (key) p.dataset.i18n = key;
    p.textContent = text;
    container.appendChild(p);
}

function showError(message, retry, key) {
    showMessage(message, 'var(--error)', key);
    if (retry) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'retry-btn';
        btn.dataset.i18n = 'try_again';
        btn.textContent = t('try_again');
        btn.addEventListener('click', retry);
        container.appendChild(btn);
    }
}

/* ---------- Unsplash search (via our own backend) ----------
   Cursor pagination + infinite scroll:
   - the first request has no cursor; every response carries `next_cursor` (null on the last page),
     which is sent back unchanged as ?cursor= to get the page that follows;
   - an IntersectionObserver watches the invisible #load-sentinel under the grid and asks for the next page
     shortly before it scrolls into view;
   - the "Load more" button stays as the fallback: it is the only loader when IntersectionObserver is missing,
     and it comes back as a "retry" when an automatic load failed. While a page is loading it doubles as
     the "Loading..." indicator. */

const AUTO_LOAD = 'IntersectionObserver' in window;

// The button is only visible when infinite scroll cannot (or may not) do the job on its own.
function syncLoadMore() {
    const more = currentView === 'search' && !!nextCursor;
    loadMoreBtn.hidden = !more || (AUTO_LOAD && !autoPaused);
}

// (Re)starts watching the sentinel. Re-observing makes the browser report the CURRENT state again, so a sentinel
// that is still near the viewport after a page was added (tall screens, few results) triggers the next load.
function watchSentinel() {
    if (!sentinelObserver || !loadSentinel) return;
    sentinelObserver.unobserve(loadSentinel);
    if (currentView === 'search' && nextCursor) sentinelObserver.observe(loadSentinel);
}

function maybeLoadMore() {
    if (currentView !== 'search' || !nextCursor || loadingMore || autoPaused) return;
    fetchWallpapers(currentQuery, { append: true });
}

async function fetchWallpapers(query, { append = false, historyMode = 'push', emptyRuns = 0, toTop = false  } = {}) {
    if (append && (!nextCursor || loadingMore)) return;      // nothing left to load, or a page is already on its way
    const requestId = ++latestRequest;
    const cleanQuery = cleanSearchTerm(query) || 'nature';
    let retry = false;

    if (append) {
        loadingMore = true;
        loadMoreBtn.hidden = false;                           // doubles as the "Loading..." indicator
        loadMoreBtn.disabled = true;
        loadMoreBtn.textContent = t('loading');
    } else {
        const nextKey = 'search:' + cleanQuery;
        rememberView(nextKey);                              // keep the view we are leaving (position, cards, cursor)
        if (restoreView(nextKey, historyMode)) return;      // a view we kept: no request, same scroll position
        if (toTop) window.scrollTo({ top: 0 });             // moved here from runSearch, so the position is saved first
        currentQuery = cleanQuery;
        currentApiQuery = translateSearchQuery(cleanQuery) || cleanQuery;   // computed once per search, so "Load more" cursors stay consistent
        nextCursor = null;
        autoPaused = false;
        setView('search', cleanQuery);
        syncUrl(historyMode);
        showMessage(t('loading'), null, 'loading');
    }

    try {
        let url = `/api/photos?query=${encodeURIComponent(currentApiQuery || cleanQuery)}`;
        if (append) url += `&cursor=${encodeURIComponent(nextCursor)}`;
        if (orientation !== 'any') url += `&orientation=${orientation}`;

        const response = await fetch(url);
        if (requestId !== latestRequest) return;
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            const detail = typeof err.detail === 'string' ? err.detail : '';
            const message = detail || (append ? t('err_more') : t('err_server'));
            if (append) {
                autoPaused = true;                            // the button comes back as "retry"
                showToast(message, true);
            } else {
                showError(message, () => fetchWallpapers(cleanQuery, { historyMode: null }), detail ? '' : 'err_server');
            }
            return;
        }

        const data = await response.json();
        if (requestId !== latestRequest) return;

        nextCursor = typeof data.next_cursor === 'string' && data.next_cursor ? data.next_cursor : null;
        const received = Array.isArray(data.results) ? data.results : [];
        const results = received.filter(matchesOrientation);

        if (!append && received.length > 0 && results.length === 0 && nextCursor && emptyRuns < MAX_EMPTY_RUNS) {
            // Photos came back, but none has the chosen orientation: quietly look at the next page
            // (the "Loading..." message stays on screen meanwhile).
            loadMoreBtn.hidden = true;
            retry = true;
        } else {
            const added = displayWallpapers(results, undefined, append);
            if (added > 0) autoPaused = false;

            // Everything on this page was already shown (or filtered out): quietly fetch the next one.
            if (append && added === 0) {
                if (nextCursor && emptyRuns < MAX_EMPTY_RUNS) {
                    retry = true;
                } else {
                    autoPaused = !!nextCursor;                // gave up: stop auto-loading, the button can continue
                    showToast(t(activeColor() ? 'color_no_more' : 'no_more'));
                }
            }
        }
    } catch (error) {
        console.error('Error:', error);
        if (requestId === latestRequest) {
            if (append) {
                autoPaused = true;
                showToast(t('err_more'), true);
            } else {
                showError(t('err_generic'), () => fetchWallpapers(cleanQuery, { historyMode: null }), 'err_generic');
            }
        }
    } finally {
        if (append) loadingMore = false;
        loadMoreBtn.disabled = false;
        loadMoreBtn.textContent = t('load_more');
        if (!retry) {
            syncLoadMore();
            watchSentinel();
            refreshColorEmpty();
        }
    }

    // Runs after `finally` so the retry's "Loading..." state isn't overwritten.
    if (retry) fetchWallpapers(cleanQuery, { append: true, emptyRuns: emptyRuns + 1 });
}

loadMoreBtn.addEventListener('click', () => {
    autoPaused = false;
    if (nextCursor) fetchWallpapers(currentQuery, { append: true });
});

if (AUTO_LOAD && loadSentinel) {
    // 600px of head start: the next page is usually there before the person reaches the bottom.
    sentinelObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) maybeLoadMore();
    }, { rootMargin: '0px 0px 600px 0px' });
}

/* ---------- orientation filter ---------- */

if (orientationBar) {
    orientationBar.addEventListener('click', e => {
        const btn = e.target.closest('button[data-orientation]');
        if (!btn) return;
        // Clicking the active button switches the filter off again ('any').
        orientation = btn.dataset.orientation === orientation ? 'any' : btn.dataset.orientation;
        storeOrientation();
        clearSnapshots();                  // saved views were fetched for the old orientation
        paintOrientation();
        if (currentView === 'search') {
            fetchWallpapers(currentQuery, { historyMode: 'replace' });
        } else if (currentView === 'home') {
            paintGridShape();
            loadHomeMix({ showLoading: true });
        }
    });
}

/* ---------- quick filter pills ----------
   The pills are static buttons in index.html (data-category = English search keyword, "" = All).
   A tap runs the SAME search as the header links (runSearch -> fetchWallpapers -> /api/photos), so orientation,
   infinite scroll, the ?q= URL, Back / Forward and the Arabic heading all work with no new code paths.
   The active pill is derived from the current view in setView(), so it also follows the header links,
   typed searches, ?q= links and the browser's Back button. */

// Highlights the pill that matches the screen: home = "All", results = the pill whose keyword equals the query
// (a custom search highlights none), favorites = none (the bar is hidden there anyway).
function paintCategories() {
    if (!categoryBar) return;
    const active = currentView === 'home' ? '' : currentView === 'search' ? currentQuery : null;
    let activePill = null;
    categoryBar.querySelectorAll('button[data-category]').forEach(b => {
        const on = b.dataset.category === active;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
        if (on) activePill = b;
    });
    if (activePill) centerPill(activePill);
}

// Scrolls ONLY the pills row (never the page) so the active pill sits in the middle.
// scrollLeft grows to the right in LTR and RTL alike, so one formula serves both; the browser clamps the ends.
function centerPill(pill) {
    const barBox = categoryBar.getBoundingClientRect();
    if (!barBox.width) return;                         // bar is hidden: nothing to scroll
    const pillBox = pill.getBoundingClientRect();
    categoryBar.scrollLeft += (pillBox.left + pillBox.width / 2) - (barBox.left + barBox.width / 2);
}

if (categoryBar) {
    categoryBar.addEventListener('click', e => {
        const pill = e.target.closest('button[data-category]');
        if (!pill) return;
        const category = pill.dataset.category;
        if (!category) {                               // "All" = the normal home view
            if (currentView !== 'home') showHome();
            return;
        }
        if (currentView === 'search' && currentQuery === category) return;   // already showing it
        runSearch(category);
    });
}

/* ---------- dominant color filter ----------
   Each wallpaper falls into ONE bucket: green | black | white | blue | orange | purple | neutral.
   - Unsplash photos already carry meta.color (a hex): classified with plain arithmetic, no image work at all.
   - Photos without it (uploads, the 3 static cards): ONE 16x16 canvas sample of the tiny lqip (data: URL) or the
     same-origin thumbnail. Cross-origin images are never drawn (tainted canvas), so they are never sampled.
   - Results are cached per photo in memory (colorCache) and sampled ones also in sessionStorage, so every image
     is analysed at most once per session.
   - Filtering only toggles `hidden` on cards that are already in the grid: no refetch, no re-render. Hidden cards
     are display:none, so their lazy images are not downloaded. New pages are filtered as they arrive, and
     displayWallpapers() returns how many NEW cards are visible, so the existing "empty page" retry logic in
     fetchWallpapers (MAX_EMPTY_RUNS) also bounds how far a rare color keeps loading pages on its own.
   The active swatch is not persisted: every visit starts on "All colors". */

const COLOR_BUCKETS = ['green', 'black', 'white', 'blue', 'orange', 'purple', 'neutral'];
const COLOR_STORE_KEY = 'greenWingsColors';
const COLOR_STORE_MAX = 300;
const colorCache = new Map();          // photoKey -> bucket ('' = could not be determined)
const colorStore = {};                 // sampled results only (mirrored to sessionStorage)
const colorPending = new Set();        // photoKeys being sampled right now
let colorFilter = '';                  // '' = all colors
let colorPaintQueued = false;

try {
    Object.entries(JSON.parse(sessionStorage.getItem(COLOR_STORE_KEY)) || {}).forEach(([k, v]) => {
        if (COLOR_BUCKETS.includes(v)) { colorStore[k] = v; colorCache.set(k, v); }
    });
} catch { /* storage unavailable: sampling simply runs again */ }

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    return [h < 0 ? h + 360 : h, s, l];
}

// The thresholds below are the only "tuning knobs": adjust them if a bucket feels too greedy.
function bucketFromRgb(r, g, b) {
    const [h, s, l] = rgbToHsl(r, g, b);
    if (l < 0.07 || (l < 0.17 && s < 0.22)) return 'black';
    if (l > 0.90 || (l > 0.78 && s < 0.25)) return 'white';
    if (s < 0.14) return 'neutral';                          // greys
    if (h >= 75 && h < 170) return 'green';
    if (h >= 170 && h < 255) return 'blue';                  // teal / cyan / blue
    if (h >= 255 && h < 335) return 'purple';                // violet / magenta
    return s >= 0.45 && l >= 0.30 ? 'orange' : 'neutral';    // warm hues: vivid = orange, muted / brown = earth
}

function storeColor(key, bucket) {
    colorStore[key] = bucket;
    const keys = Object.keys(colorStore);
    if (keys.length > COLOR_STORE_MAX) delete colorStore[keys[0]];   // oldest out
    try { sessionStorage.setItem(COLOR_STORE_KEY, JSON.stringify(colorStore)); } catch { /* ignore */ }
}

// Most common bucket among the pixels of a 16x16 thumbnail. Throws if the canvas is tainted.
function dominantBucket(img) {
    const S = 16;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = S;
    try {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return '';
        ctx.drawImage(img, 0, 0, S, S);
        const px = ctx.getImageData(0, 0, S, S).data;
        const votes = new Map();
        let best = '', top = 0;
        for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 128) continue;
            const b = bucketFromRgb(px[i], px[i + 1], px[i + 2]);
            const n = (votes.get(b) || 0) + 1;
            votes.set(b, n);
            if (n > top) { top = n; best = b; }
        }
        return best;
    } finally {
        canvas.width = canvas.height = 0;
    }
}

// Where to sample from: the base64 lqip (no network) or a same-origin thumbnail. '' = not possible.
function detectSource(meta) {
    if (typeof meta.lqip === 'string' && LQIP_RE.test(meta.lqip)) return meta.lqip;
    const src = meta.thumbUrl || meta.imageUrl;
    try { return new URL(src, location.href).origin === location.origin ? src : ''; } catch { return ''; }
}

function queueColorFilter() {          // coalesces several finished samples into one pass
    if (colorPaintQueued) return;
    colorPaintQueued = true;
    requestAnimationFrame(() => { colorPaintQueued = false; applyColorFilter(); });
}

function detectColor(key, meta) {
    if (colorPending.has(key)) return;
    const src = detectSource(meta);
    if (!src) { colorCache.set(key, ''); return; }
    colorPending.add(key);
    const finish = bucket => {
        colorPending.delete(key);
        colorCache.set(key, bucket);
        if (bucket) storeColor(key, bucket);
        queueColorFilter();
    };
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
        let bucket = '';
        try { bucket = dominantBucket(img); } catch { /* no canvas / tainted */ }
        finish(bucket);
    };
    img.onerror = () => finish('');
    img.src = src;
}

// Bucket for one wallpaper, or undefined while a sample is still running.
function colorBucket(meta) {
    const key = photoKey(meta.imageUrl);
    if (colorCache.has(key)) return colorCache.get(key) || undefined;
    if (/^#[0-9a-f]{6}$/i.test(meta.color || '')) {
        const n = parseInt(meta.color.slice(1), 16);
        const bucket = bucketFromRgb(n >> 16, (n >> 8) & 255, n & 255);
        colorCache.set(key, bucket);
        return bucket;
    }
    detectColor(key, meta);
    return undefined;
}

// The filter only applies to Home and Results (the swatches are hidden on Favorites).
const activeColor = () => (currentView === 'home' || currentView === 'search' ? colorFilter : '');

function refreshColorEmpty() {
    if (!colorEmpty) return;
    const total = container.querySelectorAll('.card').length;
    const shown = container.querySelectorAll('.card:not([hidden])').length;
    colorEmpty.hidden = !(activeColor() && total > 0 && shown === 0 && !loadingMore && (!nextCursor || autoPaused));
}

// Shows / hides the cards already in the grid. `fresh` (optional) = metas just added: returns how many of
// them are visible, which is what fetchWallpapers uses to decide whether a page was "empty".
function applyColorFilter(fresh) {
    const active = activeColor();
    container.querySelectorAll('.card').forEach(card => {
        if (!active) { card.hidden = false; return; }
        const meta = wallpaperRegistry.get(card.dataset.key);
        card.hidden = !(meta && colorBucket(meta) === active);
    });
    refreshColorEmpty();
    if (!fresh) return 0;
    if (!active) return fresh.length;
    return fresh.filter(m => colorCache.get(photoKey(m.imageUrl)) === active).length;
}

function paintColors() {
    syncFilters();
    if (!colorBar) return;
    colorBar.querySelectorAll('button[data-color]').forEach(b => {
        b.setAttribute('aria-pressed', String(b.dataset.color === colorFilter));
    });
}

function setColorFilter(next) {
    const value = COLOR_BUCKETS.includes(next) && next !== colorFilter ? next : '';   // tapping the active swatch = All colors
    if (value === colorFilter) return;
    colorFilter = value;
    clearSnapshots();                                  // saved views were filtered for the old color
    paintColors();
    applyColorFilter();
    autoPaused = false;                                // a new color gets a fresh chance to auto-load
    syncLoadMore();
    watchSentinel();                                   // sentinel still in view (everything hidden)? load the next page
}

if (colorBar) {
    colorBar.addEventListener('click', e => {
        const sw = e.target.closest('button[data-color]');
        if (sw) setColorFilter(sw.dataset.color);
    });
}

/* ---------- mobile filters sheet (<=650px) ----------
   On phones the EXISTING orientation + color elements are moved into the <dialog>; on wider screens they go back
   to where they were (marked by two comment nodes). Their click handlers live on the elements themselves, so
   they travel along: a change inside the sheet runs the same code as before, including clearSnapshots().
   The badge is computed from the state variables (orientation, colorFilter) and refreshed by paintOrientation()
   / paintColors(), which every state change already calls. */

const filtersBtn = $('#filtersBtn');
const filtersBadge = $('#filtersBadge');
const filtersSheet = $('#filtersSheet');
const filtersSlotOrientation = $('#filtersSlotOrientation');
const filtersSlotColor = $('#filtersSlotColor');
const phoneMQ = window.matchMedia('(max-width: 650px)');
const SHEET_OK = !!(filtersBtn && filtersSheet && orientationBar && colorBar && typeof filtersSheet.showModal === 'function');
const orientHome = document.createComment('orientation-filter');
const colorHome = document.createComment('color-filter');

function syncFilters() {
    if (!filtersBtn || !filtersBadge) return;
    const n = (orientation !== 'any' ? 1 : 0) + (colorFilter ? 1 : 0);
    filtersBadge.textContent = String(n);
    filtersBadge.hidden = n === 0;
    filtersBtn.classList.toggle('is-active', n > 0);
    if (n > 0) filtersBtn.setAttribute('aria-label', t('filters_active', { n }));
    else filtersBtn.removeAttribute('aria-label');          // the visible text is the name
    if (filtersSheet && filtersSheet.open && currentView !== 'home' && currentView !== 'search') filtersSheet.close();
}

function placeFilters() {
    if (!SHEET_OK) return;
    if (phoneMQ.matches) {
        filtersSlotOrientation.append(orientationBar);
        filtersSlotColor.append(colorBar);
    } else {
        if (filtersSheet.open) filtersSheet.close();
        orientHome.after(orientationBar);
        colorHome.after(colorBar);
    }
}

if (filtersBtn && !SHEET_OK) filtersBtn.hidden = true;     // no <dialog> support: the inline filters simply stay put

if (SHEET_OK) {
    orientationBar.before(orientHome);
    colorBar.before(colorHome);

    filtersBtn.addEventListener('click', () => {
        if (filtersSheet.open) return;
        document.documentElement.classList.add('info-lock');
        filtersSheet.showModal();
        const body = filtersSheet.querySelector('.info-body');
        if (body) body.scrollTop = 0;
    });

    // Close on the dark backdrop, but not when a drag merely ends there (same as the info dialogs).
    let pressedBackdrop = false;
    filtersSheet.addEventListener('pointerdown', e => { pressedBackdrop = e.target === filtersSheet; });
    filtersSheet.addEventListener('click', e => { if (e.target === filtersSheet && pressedBackdrop) filtersSheet.close(); });
    filtersSheet.addEventListener('close', () => {
        if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('info-lock');
    });

    phoneMQ.addEventListener('change', placeFilters);
    placeFilters();
}
/* ---------- resolution badge ---------- */

function getQualityLabel(w, h) {
    const longEdge = Math.max(w, h);
    if (longEdge >= 3840) return { text: '4K UHD' };
    if (longEdge >= 2560) return { text: '2K QHD' };
    if (longEdge >= 1920) return { text: 'FULL HD' };
    if (longEdge >= 1280) return { text: 'HD', subtle: true };
    return { text: 'SD', subtle: true };
}

// knownW/knownH = real original size (from the API). Cards load resized thumbnails, so measuring
// the loaded image would always say "HD". Without known sizes, full-size images are measured instead.
function attachQualityBadge(card, knownW, knownH) {
    const apply = (w, h) => {
        if (!w || !h || card.querySelector('.quality-badge')) return;
        const { text, subtle } = getQualityLabel(w, h);
        const badge = document.createElement('span');
        badge.className = 'quality-badge' + (subtle ? ' hd-subtle' : '');
        badge.textContent = text;
        card.appendChild(badge);
    };

    if (knownW && knownH) { apply(knownW, knownH); return; }

    const imgEl = card.querySelector('img');
    if (!imgEl || card.dataset.thumb) return;
    if (imgEl.complete) apply(imgEl.naturalWidth, imgEl.naturalHeight);
    else imgEl.addEventListener('load', () => apply(imgEl.naturalWidth, imgEl.naturalHeight), { once: true });
}

/* ---------- rendering (XSS-safe: no innerHTML with dynamic data) ---------- */

const ICON_NS = 'http://www.w3.org/2000/svg';
const ICONS = {   // Lucide, 24x24 grid (ISC license)
    heart: [['path', { d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' }]],
    leaf: [
        ['path', { d: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z' }],
        ['path', { d: 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' }]
    ],
    link: [
        ['path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }],
        ['path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }]
    ],
    star: [['polygon', { points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }]],
    phone: [
        ['rect', { x: '5', y: '2', width: '14', height: '20', rx: '2', ry: '2' }],
        ['path', { d: 'M12 18h.01' }]
    ],
};

// Same XSS-safe approach as downloadIcon(): DOM methods only, never innerHTML.
function makeIcon(name) {
    const svg = document.createElementNS(ICON_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    (ICONS[name] || []).forEach(([tag, attrs]) => {
        const el = document.createElementNS(ICON_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        svg.appendChild(el);
    });
    return svg;
}

function downloadIcon() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    [
        ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
        ['polyline', { points: '7 10 12 15 17 10' }],
        ['line', { x1: 12, y1: 15, x2: 12, y2: 3 }]
    ].forEach(([tag, attrs]) => {
        const el = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        svg.appendChild(el);
    });
    return svg;
}

// labelKey (+ optional vars) instead of a fixed string, so the label follows the language switcher.
function makeDownloadButton({ labelKey, vars, url, mode, key, photoId, secondary, save }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'download-btn' + (secondary ? ' secondary' : '');
    if (url) btn.dataset.downloadUrl = url;
    if (mode) btn.dataset.mode = mode;
    if (key) btn.dataset.key = key;
    if (photoId) btn.dataset.photoId = photoId;
    if (save) btn.dataset.save = '1';                  // iOS only (see GW_SAVE):
    const text = document.createElement('span');
    text.className = 'btn-label';
    text.dataset.i18n = labelKey;
    if (vars) text.dataset.i18nVars = JSON.stringify(vars);
    text.textContent = t(labelKey, vars);
    btn.append(downloadIcon(), text);
    return btn;
}

function makeLink(text, href) {
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dir = 'auto';                    // Latin names stay tidy inside Arabic sentences
    return a;
}

// "Photo by <name> on Unsplash" with links (required by the Unsplash API guidelines).
// The sentence template comes from the translations, so the word order can differ per language.
// Author data lives on the element (already validated by unsplashLink) so it can be re-filled on language change.
// The full sentence is also set as a hover tooltip (title), because long author names get clamped to two lines.
function fillAttribution(p) {
    p.replaceChildren();
    t('photo_by').split(/(\{name\}|\{site\})/).forEach(part => {
        if (part === '{name}') p.append(makeLink(p.dataset.authorName, p.dataset.authorHref));
        else if (part === '{site}') p.append(makeLink('Unsplash', unsplashLink('https://unsplash.com')));
        else if (part) p.append(part);
    });
    p.title = p.textContent;
}

function buildSubtitle(meta) {
    const p = document.createElement('p');
    const authorHref = meta.authorName && meta.authorUrl ? unsplashLink(meta.authorUrl) : null;
    if (authorHref) {
        p.className = 'attribution';
        p.dataset.authorName = meta.authorName;
        p.dataset.authorHref = authorHref;
        fillAttribution(p);
    } else {
        p.textContent = meta.subtitle || '';
        if (meta.subtitle) p.title = meta.subtitle;       // full text on hover
    }
    return p;
}

// opts.eager = above the fold (load now); opts.priority = the single most important image (LCP candidate).
function buildWallpaperCard(meta, opts = {}) {
    const { imageUrl, title } = meta;
    wallpaperRegistry.set(imageUrl, meta);

    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.key = imageUrl;
    if (meta.thumbUrl && meta.thumbUrl !== imageUrl) card.dataset.thumb = '1';

    const img = document.createElement('img');
    img.className = 'main-card-img';
    applyImageCors(img, meta.thumbUrl || imageUrl);      // before srcset / src (Unsplash only)
    img.loading = opts.eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    if (opts.priority) img.setAttribute('fetchpriority', 'high');
    if (meta.thumbSrcset) {
        img.sizes = THUMB_SIZES;
        img.srcset = meta.thumbSrcset;
    }
    img.src = meta.thumbUrl || imageUrl;
    img.alt = title;

    // Blur-up: .card-media holds the photo's own colour, a blurred placeholder underneath, and the sharp image on top.
    // (Style values are set through the DOM, never through markup, so the strict style-src CSP is untouched.)
    const media = document.createElement('div');
    media.className = 'card-media';
    if (/^#[0-9a-f]{3,8}$/i.test(meta.color || '')) media.style.backgroundColor = meta.color;

    const placeholderUrl = placeholderFor(meta);
    let placeholder = null;
    if (placeholderUrl) {
        placeholder = document.createElement('div');
        placeholder.className = 'card-lqip';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.style.backgroundImage = `url("${placeholderUrl}")`;
        media.append(placeholder);
    }
    media.append(img);
    revealWhenLoaded(img, placeholder);

    const open = document.createElement('button');       // invisible, stretched over the whole card
    open.type = 'button';
    open.className = 'card-open';
    open.setAttribute('aria-label', title);
    open.title = title;                                   // full title on hover

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'favorite-btn';
    favBtn.setAttribute('data-src', imageUrl);
    favBtn.setAttribute('aria-label', t('fav_add'));
    favBtn.setAttribute('aria-pressed', 'false');
    favBtn.append(makeIcon('heart'));

    const info = document.createElement('div');
    info.className = 'card-info';
    const h3 = document.createElement('h3');
    h3.textContent = title;
    info.append(h3, buildSubtitle(meta));

    card.append(media, open, favBtn, info);
    return card;
}

const capitalize = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Accepts: a URL string (legacy favorites), an Unsplash result from /api/photos, or a stored meta object.
function normalizeItem(item) {
    if (typeof item === 'string') {
        return { imageUrl: item, thumbUrl: sizedUrl(item, { w: THUMB_WIDTH, q: 75 }), title: t('wp_default'), subtitle: t('sub_favorite'), downloadUrl: item };
    }
    if (item && item.urls) {
        const raw = item.urls.raw || '';
        const regular = item.urls.regular || raw;
        if (!regular) return null;
        return {
            imageUrl: regular,
            thumbUrl: raw ? sizedUrl(raw, { w: THUMB_WIDTH, q: THUMB_Q, fm: 'webp', fit: 'max' }) : regular,
            thumbSrcset: raw ? thumbSrcset(raw) : '',
            fullUrl: raw ? sizedUrl(raw, { w: lightboxWidth(), q: 80, fm: 'jpg', fit: 'max' }) : regular,
            rawUrl: raw,
            downloadUrl: raw || regular,
            // Unsplash requires this URL to report a download; the server validates its exact shape again.
            downloadLocation: typeof item.download_location === 'string' ? item.download_location : '',
            photoId: item.id,
            title: capitalize(item.description) || t('wp_default'),
            authorName: item.user?.name,
            authorUrl: item.user?.url,
            subtitle: t('by_name', { name: item.user?.name || t('unknown') }),
            width: item.width,
            height: item.height,
            color: item.color,
            blurHash: typeof item.blur_hash === 'string' ? item.blur_hash : ''
        };
    }
    if (item && item.imageUrl) {
        return {
            downloadUrl: item.imageUrl,
            title: t('wp_default'),
            subtitle: t('sub_favorite'),
            ...item,
            thumbUrl: item.thumbUrl || sizedUrl(item.imageUrl, { w: THUMB_WIDTH, q: 75 })
        };
    }
    return null;
}

function uploadMeta(w) {
    return {
        imageUrl: w.image_url,
        thumbUrl: w.thumb_url || w.image_url,     // server-made 800px WebP
        lqip: typeof w.lqip === 'string' ? w.lqip : '',   // server-made tiny base64 WebP (blur-up placeholder)
        title: w.title || t('wp_untitled'),
        subtitle: w.description || t('sub_uploaded'),
        downloadUrl: w.image_url,
        width: w.width || undefined,
        height: w.height || undefined
    };
}

// headingKey / textKey are translation keys (the elements carry data-i18n, so they follow the language switcher).
// Colours use CSS variables so the empty state is readable in both themes.
function buildEmptyState(headingKey, textKey) {
    const box = document.createElement('div');
    box.style.cssText = 'text-align:center;width:100%;padding:60px 20px;color:var(--text-soft);grid-column:1/-1;';

    const icon = document.createElement('div');
    icon.className = 'empty-icon';
    icon.appendChild(makeIcon('leaf'));

    const h = document.createElement('h3');
    h.style.cssText = 'color:var(--heading);margin-bottom:8px;font-size:1.2rem;';
    h.dataset.i18n = headingKey;
    h.textContent = t(headingKey);

    const desc = document.createElement('p');
    desc.style.cssText = 'color:var(--text-soft);max-width:400px;margin:0 auto;font-size:0.95rem;';
    desc.dataset.i18n = textKey;
    desc.textContent = t(textKey);

    box.append(icon, h, desc);
    return box;
}
// "No results" state for searches. The <p> carries data-i18n, so applyLanguage() re-translates it
// automatically if the visitor switches EN <-> AR while it is on screen.
function buildNoResults() {
    const NS = 'http://www.w3.org/2000/svg';
    const box = document.createElement('div');
    box.className = 'no-results';

    const icon = document.createElement('div');
    icon.className = 'no-results-icon';
    icon.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', '11');
    circle.setAttribute('cy', '11');
    circle.setAttribute('r', '7');
    const handle = document.createElementNS(NS, 'line');
    handle.setAttribute('x1', '21');
    handle.setAttribute('y1', '21');
    handle.setAttribute('x2', '16.65');
    handle.setAttribute('y2', '16.65');
    svg.append(circle, handle);
    icon.appendChild(svg);

    const msg = document.createElement('p');
    msg.dataset.i18n = 'no_results';
    msg.textContent = t('no_results');

    const chips = document.createElement('div');
    chips.className = 'no-results-chips';
    ['forest', 'mountains', 'ocean', 'sunset'].forEach(k => {     // stay English: they are Unsplash keywords
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = k;
        b.addEventListener('click', () => runSearch(k));
        chips.appendChild(b);
    });

    box.append(icon, msg, chips);
    return box;
}
const hasCard = key => !!container.querySelector(`.card[data-key="${CSS.escape(key)}"]`);


// Returns how many NEW cards were added (0 when everything was a duplicate or empty).
function displayWallpapers(items, empty, append = false) {
    // "Append" onto a grid that holds no cards yet (e.g. only skeletons / a message) behaves like a fresh render.
    const fresh = !append || !container.querySelector('.card');

    // Fresh render: always wipe old cards, old errors, skeletons and the "Loading..." text.
   if (fresh) { container.innerHTML = ''; renderedOrientation = orientation; }

    // Stable keys of everything already shown + everything accepted from this batch:
    // a photo can never be rendered twice, even if it comes back with a different URL.
    const seen = new Set();
    if (!fresh) {
        container.querySelectorAll('.card').forEach(card => {
            if (card.dataset.key) seen.add(photoKey(card.dataset.key));
        });
    }

    const metas = (items || [])
        .map(normalizeItem)
        .filter(Boolean)
        .filter(m => {
            const key = photoKey(m.imageUrl);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

    // Fresh render with nothing to show: the container is already empty, so show ONLY the message and stop.
    // `empty` is only passed for Favorites; a search with 0 results gets the "no results" message.
    if (fresh && metas.length === 0) {
        container.appendChild(empty ? buildEmptyState(empty.heading, empty.text) : buildNoResults());
        return 0;   // nothing renders underneath the message
    }

    // Above the fold = the first row of a fresh render on Results / Favorites. On Home the hero and the
    // Wallpaper of the Day sit above the grid, and later pages (append) are always below the fold: those stay lazy.
    const eagerCount = fresh && currentView !== 'home' ? aboveFoldCount() : 0;

    // Build off-DOM, insert once: a single layout pass instead of one per card.
    const fragment = document.createDocumentFragment();
    metas.forEach((meta, index) => {
        const card = buildWallpaperCard(meta, {
            eager: index < eagerCount,
            priority: index === 0 && eagerCount > 0
        });
        attachQualityBadge(card, meta.width, meta.height);
        fragment.appendChild(card);
    });
    container.appendChild(fragment);
    updateFavoriteButtons();
    return applyColorFilter(metas);   // hides non-matching cards; returns how many NEW cards are visible
}

function prependWallpaperCard(wallpaper) {
    if (!wallpaper || !wallpaper.image_url || hasCard(wallpaper.image_url)) return;
    const meta = uploadMeta(wallpaper);
    if (!matchesOrientation(meta)) return;
    const card = buildWallpaperCard(meta);
    attachQualityBadge(card, meta.width, meta.height);
    container.prepend(card);
    updateFavoriteButtons();
}

function initStaticCards() {
    container.querySelectorAll('.card').forEach(card => {
        const img = card.querySelector('img');
        const dl = card.querySelector('.download-btn');
        if (img) {
            const src = img.getAttribute('src');
            const fav = card.querySelector('.favorite-btn');
            if (fav) fav.setAttribute('data-src', src);
            card.dataset.key = src;
            wallpaperRegistry.set(src, {
                imageUrl: src,
                thumbUrl: src,
                title: card.querySelector('h3')?.textContent || t('wp_default'),
                subtitle: card.querySelector('p')?.textContent || '',
                downloadUrl: dl?.getAttribute('data-download-url') || src

            });
        }
        attachQualityBadge(card);
    });
}

/* Approved uploads: GET /api/wallpapers -> [{image_url, thumb_url, lqip, width, height, title, description}] newest first */
function renderUploaded() {
    if (currentView !== 'home') return;
    [...uploadedWallpapers].reverse().forEach(prependWallpaperCard);
    applyColorFilter();
}

async function loadUploadedWallpapers() {
    try {
        const response = await fetch('/api/wallpapers');
        if (!response.ok) return;
        const list = await response.json();
        if (Array.isArray(list)) {
            uploadedWallpapers = list;
            renderUploaded();
        }
    } catch { /* endpoint not available: ignore */ }
}

/* ---------- save to Photos (iOS / iPadOS share sheet) ----------
   GW_SAVE.deliver(items, { key, fallback }) hands finished image blobs to the person:
   - iOS / iPadOS with file sharing: the system share sheet ("Save Image" = Photos). All items go into ONE
     navigator.share({ files }) call; if the sheet cannot take them together, they are plain downloads instead
     (share is never called twice in a row).
   - everything else (desktop, Android, old iOS): plain blob downloads, exactly as before.
   Results: 'shared' | 'cancelled' (AbortError, not an error) | 'downloaded' | 'retry'.
   'retry' = Safari refused the share because the tap's user activation had expired (NotAllowedError after the
   crop / blur / gradient work). The items were downloaded as a fallback AND kept in memory for 2 minutes, so the
   next tap can call GW_SAVE.take(key) and share them instantly, inside a fresh tap.
   blur-tool.js and gradient-studio.js use the same object (window.GW_SAVE). */

const GW_SAVE = (function () {
    // Since iPadOS 13 an iPad reports itself as a Mac, so it is recognised by its touch screen.
    const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const RETRY_MS = 2 * 60 * 1000;
    let pending = null;                                   // { key, items, at }

    const canShare = files => {
        try { return typeof navigator.canShare === 'function' && !!navigator.canShare({ files }); } catch { return false; }
    };
    const enabled = !!(IOS && typeof navigator.share === 'function' && (() => {
        try { return canShare([new File([new Uint8Array(1)], 'probe.jpg', { type: 'image/jpeg' })]); } catch { return false; }
    })());

    // The unchanged blob download (several files get a short gap between them).
    function download(items) {
        items.forEach((item, i) => {
            const run = () => {
                const url = URL.createObjectURL(item.blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = item.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 10000);
            };
            if (i === 0) run(); else setTimeout(run, i * 400);
        });
    }

    async function deliver(items, opts = {}) {
        const key = opts.key || '';
        const fallback = typeof opts.fallback === 'function' ? opts.fallback : download;
        if (!enabled) { fallback(items); return 'downloaded'; }

        let files;
        try {
            files = items.map(i => new File([i.blob], i.name, { type: i.blob.type || 'image/jpeg' }));
        } catch { fallback(items); return 'downloaded'; }
        if (!canShare(files)) { fallback(items); return 'downloaded'; }   // e.g. two files together are not allowed

        try {
            await navigator.share({ files });
            pending = null;
            return 'shared';
        } catch (error) {
            const name = error && error.name;
            if (name === 'AbortError') {
    pending = { key, items, at: Date.now() };
    return 'cancelled';
}
fallback(items);
if (name === 'NotAllowedError' && key) {
    items.counted = true;   // the fallback download gets reported now
    pending = { key, items, at: Date.now() };
    return 'retry';
}
        }
    }

    // Items kept by 'retry' / 'cancelled' for this key (once, for 2 minutes), else null.
    function take(key) {
        const p = pending;
        if (!p || !key || p.key !== key) return null;
        pending = null;
        return Date.now() - p.at <= RETRY_MS ? p.items : null;
    }
    return { enabled, deliver, take };
})();
window.GW_SAVE = GW_SAVE;

/* ---------- download handling ---------- */

const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

document.addEventListener('click', async function (e) {
    const button = e.target.closest('.download-btn');
    if (!button) return;
    e.preventDefault();
    if (button.dataset.action === 'share') { shareDetail(); return; }   // "Copy link" reuses the button style
    if (button.disabled) return;

    let imageUrl = button.getAttribute('data-download-url');
    let sizeTag = '';
    let screenJob = null;                          // set for "Download for my screen"
    if (button.dataset.mode === 'screen') {
        const meta = wallpaperRegistry.get(button.dataset.key);
        if (meta && meta.rawUrl) {
            const size = smartSize(meta);          // recalculated now (the device may have been rotated)
            imageUrl = smartUrl(meta, size);       // fallback URL (server-side crop)
            sizeTag = `-${size.w}x${size.h}`;
            screenJob = { meta, size };
        }
    }
    if (!imageUrl) return;

    const photoId = button.dataset.photoId;
    const save = button.dataset.save === '1' && GW_SAVE.enabled;   // iOS "Save to Photos" button
    const notch = !!window.GWNotch?.on();
    const saveKey = save ? imageUrl + (notch ? '#notch' : '') : '';
    const label = button.querySelector('.btn-label') || button;
    const originalText = label.textContent;
    label.textContent = t('downloading');
    button.disabled = true;

    try {
       let blob = null;
        // "Tap again" after a blocked share: the file already exists, so share it right now (the tap is still fresh).
        const retry = save ? GW_SAVE.take(saveKey) : null;
        if (retry) blob = retry[0].blob;

        // Preferred: aspect-ratio-safe crop done in the browser (never stretches the photo).
        if (screenJob && !blob) {
            try {
                blob = await buildScreenBlob(screenJob.meta, screenJob.size);
            } catch (cropError) {
                console.warn('In-browser crop failed, using the server-side crop instead:', cropError);
            }
        }

        // Normal downloads, and the fallback for the screen download.
        if (!blob) {
            const response = await fetch(imageUrl);
            if (!response.ok) throw new Error('Network response was not ok');
            blob = await response.blob();
        }
        if (notch && !retry) blob = await window.GWNotch.applyToBlob(blob);
       const ext = EXTENSIONS[blob.type] || 'jpg';
        const fileName = `green-wings-${photoId || Date.now()}${sizeTag}.${ext}`;
        let outcome = 'downloaded';

        if (save) {
            // iOS / iPadOS: system share sheet ("Save Image" = Photos). deliver() never throws; it falls back to the blob download.
            outcome = await GW_SAVE.deliver([{ blob, name: fileName }], { key: saveKey });
        } else {
            // Desktop, Android and every other button: the unchanged one-click blob download.
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(blobUrl);
        }

        if (outcome !== 'cancelled' && !(retry && retry.counted)){         // a dismissed sheet is not a download; a retry tap was counted already
            const cur = lbItems[lbIndex];
            trackDownload(photoId, cur && cur.photoId === photoId ? cur.downloadLocation : '');
        }
        if (outcome === 'retry') showToast(t('save_retry'));
        else if (outcome === 'downloaded') showToast(t('dl_ok'));
        // 'shared': the system sheet already confirmed it. 'cancelled': nothing to report.
    } catch (error) {
        console.error('Download failed:', error);
        window.open(imageUrl, '_blank', 'noopener');
        const cur = lbItems[lbIndex];
        trackDownload(photoId, cur && cur.photoId === photoId ? cur.downloadLocation : '');
        showToast(t('dl_fail'), true);
    } finally {
        // Re-translate from the key (in case the language was switched while downloading).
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
});

/* ---------- photo detail view (opens when a card is clicked; arrows, swipe, keyboard, deep links) ----------
   Arrows stay physical left/right on purpose: ArrowLeft / swipe-right = previous in both languages.
   Deep links: opening a photo adds &photo=ID to the URL (one history entry), arrows only REPLACE it, so a single
   Back press always closes the viewer. A shared /?photo=ID link opens the viewer directly. */

const imageModal = $('#imageModal');
const modalImg = $('#modalImg');
const closeModalBtn = $('.close-modal');
const prevBtn = $('#prevImg');
const nextBtn = $('#nextImg');
const detailTitle = $('#detailTitle');
const detailAuthor = $('#detailAuthor');
const detailMeta = $('#detailMeta');
const detailActions = $('#detailActions');

let lbItems = [];      // metadata of the cards currently in the grid
let lbIndex = 0;
let lastFocused = null;

const lightboxOpen = () => imageModal.style.display === 'flex';

function metaRow(labelKey, value) {
    const row = document.createElement('div');
    row.className = 'detail-row';
    const dt = document.createElement('dt');
    dt.dataset.i18n = labelKey;
    dt.textContent = t(labelKey);
    const dd = document.createElement('dd');
    dd.textContent = value;
    row.append(dt, dd);
    return row;
}

function makeDetailFavButton(meta) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'detailFav';
    btn.className = 'detail-fav-btn';
    btn.dataset.src = meta.imageUrl;
    const label = document.createElement('span');
    label.className = 'btn-label';
    btn.append(makeIcon('heart'), label);
    return btn;
}

// "Copy link": same look as the secondary download button (no new CSS). Handled at the top of the download click handler.
function makeShareButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'download-btn secondary';
    btn.dataset.action = 'share';
    const text = document.createElement('span');
    text.className = 'btn-label';
    text.dataset.i18n = 'share_link';
    text.textContent = t('share_link');
    btn.append(makeIcon('link'), text);
    return btn;
}

// "Download Lock + Home Set": NOT a .download-btn on purpose (that class is hooked by the global download
// handler and by the blur capture handler). blur-tool.js handles clicks on .set-btn.
function makeSetButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'set-btn';
    btn.dataset.action = 'set';
    const text = document.createElement('span');
    text.className = 'btn-label';
    const labelKey = GW_SAVE.enabled ? 'save_set' : 'dl_set';
    text.dataset.i18n = labelKey;
    text.textContent = t(labelKey);
    btn.append(makeIcon('phone'), text);
    return btn;
}

function shareDetail() {
    const meta = lbItems[lbIndex];
    if (!meta || !meta.photoId) return;
    const url = location.origin + '/?photo=' + encodeURIComponent(meta.photoId);   // clean link: no q / o / view
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        navigator.share({ url }).catch(() => { /* cancelled */ });
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => showToast(t('link_copied')), () => { /* blocked */ });
    }
}

function paintDetailFavorite() {
    const btn = $('#detailFav');
    const meta = lbItems[lbIndex];
    if (!btn || !meta) return;
    const isFav = favoriteKeys.has(photoKey(meta.imageUrl));
    btn.classList.toggle('is-favorite', isFav);
    btn.setAttribute('aria-pressed', String(isFav));
    btn.querySelector('.btn-label').textContent = t(isFav ? 'fav_remove' : 'fav_add');
}
const PV_OPEN = {
    en: 'Preview on screen', de: 'Auf dem Bildschirm ansehen', es: 'Ver en pantalla',
    fr: 'Aperçu à l’écran', nl: 'Bekijk op scherm', ar: 'معاينة على الشاشة'
};


const cropFocus = new Map();   // imageUrl -> {x, y}, this visit only
function makePreviewButton(meta) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preview-btn';
    btn.textContent = PV_OPEN[lang] || PV_OPEN.en;
    btn.addEventListener('click', async () => {
        const src = meta.fullUrl || meta.imageUrl;
        try {
            const { openPreview } = await import('/static/js/preview.js?v2');
            await openPreview({
    src, cors: isUnsplashImage(src), lang, size: smartSize(meta),
    focus: cropFocus.get(meta.imageUrl),
    onChange: f => f ? cropFocus.set(meta.imageUrl, f) : cropFocus.delete(meta.imageUrl)
});
        } catch (error) {
            console.error('Preview failed:', error);
            showToast(t('err_generic'), true);
        }
    });
    return btn;
}
// Text side of the panel (also re-run when the language changes).
function renderDetailInfo() {
    const meta = lbItems[lbIndex];
    if (!meta) return;

    detailTitle.textContent = meta.title || t('wp_default');
    detailAuthor.replaceChildren(buildSubtitle(meta));   // "Photo by <name> on Unsplash" (linked, with UTM), or the upload description

    detailMeta.replaceChildren();
    if (meta.width && meta.height) {
        detailMeta.append(
            metaRow('detail_dimensions', `\u2066${meta.width} × ${meta.height} px\u2069`),
            metaRow('detail_quality', getQualityLabel(meta.width, meta.height).text)
        );
    }
    detailMeta.hidden = !detailMeta.childElementCount;

    detailActions.replaceChildren();
    if (meta.rawUrl && meta.photoId) {
        const { w, h } = smartSize(meta);
        detailActions.append(
             makeDownloadButton({ labelKey: GW_SAVE.enabled ? 'save_screen' : 'dl_screen', vars: { w, h }, mode: 'screen', key: meta.imageUrl, photoId: meta.photoId, save: GW_SAVE.enabled }),
            makeDownloadButton({ labelKey: 'dl_original', url: meta.rawUrl, photoId: meta.photoId, secondary: true })
        );
    } else {
         detailActions.append(makeDownloadButton({ labelKey: GW_SAVE.enabled ? 'save_photos' : 'dl_full', url: meta.downloadUrl, save: GW_SAVE.enabled }));
    }
    detailActions.append(makePreviewButton(meta));
    detailActions.append(makeSetButton());                       // Lock + Home set: every wallpaper type
    if (meta.photoId) detailActions.append(makeShareButton());   // uploads and static cards have no public id
    if (!meta.ai) detailActions.append(makeDetailFavButton(meta));
    paintDetailFavorite();
}

// urlMode: 'push' = opening (new history entry), 'replace' = arrows, 'none' = the URL is already right
function renderDetail(urlMode = 'replace') {
    const meta = lbItems[lbIndex];
    if (!meta) return;
    if (window.GWBlur) window.GWBlur.reset();     // new wallpaper -> blur back to 0px
    const full = meta.fullUrl || meta.imageUrl;
    const preview = meta.thumbUrl || full;

    modalImg.alt = meta.title || '';
    applyImageCors(modalImg, preview);            // before src; also clears it again for local / upload photos
    modalImg.src = preview;                       // already cached from the grid, so it shows instantly
    if (full !== preview) {                       // then swap in the sharp version once it has loaded
        const loader = new Image();
        applyImageCors(loader, full);             // before src (Unsplash only)
        loader.onload = () => {
            if (lightboxOpen() && lbItems[lbIndex] === meta) {
                applyImageCors(modalImg, full);   // same mode as the loader, so the browser reuses its download
                modalImg.src = full;
            }
        };
        loader.src = full;
    }

    renderDetailInfo();
    prevBtn.hidden = nextBtn.hidden = lbItems.length < 2;
    syncDetailUrl(meta, urlMode);
}

// Keeps ?photo=ID in the address bar in step with the photo on screen.
function syncDetailUrl(meta, mode) {
    detailPhotoId = meta.photoId || null;
    if (mode === 'none') return;
    const url = currentUrl();
    if (url === location.pathname + location.search) return;
    if (mode === 'push') history.pushState({ lb: 1 }, '', url);
    else history.replaceState(history.state, '', url);
}

function showDetail(items, index, pushUrl) {
    lbItems = items;
    lbIndex = index;
    if (!lightboxOpen()) lastFocused = document.activeElement;
    imageModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    renderDetail(pushUrl ? 'push' : 'none');
    closeModalBtn.focus();
}

function openDetail(card, pushUrl = true) {
    const items = [...container.querySelectorAll('.card:not([hidden])')]   // hidden (color-filtered) cards are skipped
        .map(c => wallpaperRegistry.get(c.dataset.key))
        .filter(Boolean);
    showDetail(items, Math.max(0, items.findIndex(m => m.imageUrl === card.dataset.key)), pushUrl);
}

// UI only: the URL is already handled by the caller.
function hideDetail() {
    detailPhotoId = null;
    imageModal.style.display = 'none';
    if (window.GWBlur) window.GWBlur.reset();     // closing -> blur back to 0px
    modalImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
}

function closeLightbox() {
    if (!lightboxOpen()) return;
    if (history.state && history.state.lb) { history.back(); return; }   // popstate -> syncDetailFromUrl -> hideDetail
    detailPhotoId = null;                                                // opened by a direct link: stay inside the app
    if (new URLSearchParams(location.search).has('photo')) history.replaceState(null, '', currentUrl());
    hideDetail();
}

function stepLightbox(direction) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + direction + lbItems.length) % lbItems.length;
    renderDetail();
}

function findCardByPhotoId(id) {
    for (const c of container.querySelectorAll('.card:not([hidden])')) {
        const m = wallpaperRegistry.get(c.dataset.key);
        if (m && m.photoId === id) return c;
    }
    return null;
}

// Shared link to a photo that is not in the grid: fetch it once from our own backend.
let deepToken = 0;
async function openPhotoById(id) {
    const token = ++deepToken;
    try {
        const response = await fetch('/api/photos/' + encodeURIComponent(id));
        if (!response.ok) throw new Error(String(response.status));
        const meta = normalizeItem(await response.json());
        if (!meta || token !== deepToken || readUrlState().photo !== id) return;   // the URL moved on meanwhile
        wallpaperRegistry.set(meta.imageUrl, meta);   // the screen download and the heart look photos up here
        showDetail([meta], 0, false);
    } catch {
        if (token !== deepToken) return;
        history.replaceState(null, '', currentUrl());  // drop the dead ?photo=
        showToast(t('photo_missing'), true);
    }
}

// Called with the ?photo= id from the URL (or null) on load and on every Back / Forward.
function syncDetailFromUrl(id) {
    if (!id) { if (lightboxOpen()) hideDetail(); return; }
    const shown = lbItems[lbIndex];
    if (lightboxOpen() && shown && shown.photoId === id) return;
    const card = findCardByPhotoId(id);
    if (card) openDetail(card, false); else openPhotoById(id);
}

function trapFocus(e) {   // keeps Tab inside the open dialog
    const focusable = [...imageModal.querySelectorAll('button:not([hidden]):not(:disabled), a[href]')];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

container.addEventListener('click', e => {
    const open = e.target.closest('.card-open');
    if (open) openDetail(open.closest('.card'));
});

closeModalBtn.addEventListener('click', closeLightbox);
prevBtn.addEventListener('click', () => stepLightbox(-1));
nextBtn.addEventListener('click', () => stepLightbox(1));
imageModal.addEventListener('click', e => { if (e.target === imageModal) closeLightbox(); });

let touchStartX = null;
imageModal.addEventListener('touchstart', e => {
    touchStartX = e.target.closest('.detail-media') ? e.changedTouches[0].clientX : null;   // swipe on the photo only
}, { passive: true });
imageModal.addEventListener('touchend', e => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
});
/* ---------- swipe down to close (phones / iPad portrait, same breakpoint as the pinned bar) ----------
   A separate block: the horizontal swipe above is not modified. Listeners are delegated on #imageModal, so the
   re-rendering of #detailActions (language change, next photo) never affects them. No animation: it just closes. */
(function () {
    const MOBILE = window.matchMedia('(max-width: 900px)');
    const CLOSE_DISTANCE = 80;     // px the finger must travel down
    const H_LIMIT = 50;            // same threshold as the horizontal swipe: above it, that swipe owns the gesture
    const SKIP = 'input, button, a, select, textarea, summary, [role="slider"], .blur-tool, .detail-actions';
    let card = null, x0 = 0, y0 = 0, live = false;

    const cancel = () => { live = false; card = null; };

    imageModal.addEventListener('touchstart', e => {
        cancel();
        if (!MOBILE.matches || !lightboxOpen() || e.touches.length !== 1) return;
        if (e.target.closest(SKIP)) return;                       // blur slider, buttons, links, the action bar
        const c = e.target.closest('.detail');
        if (!c || c.scrollTop > 0) return;                        // card must be at the very top
        card = c;
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
        live = true;
    }, { passive: true });

    imageModal.addEventListener('touchmove', e => {
        if (!live) return;
        const t = e.touches[0];
        const dx = t.clientX - x0;
        const dy = t.clientY - y0;
        if (e.touches.length !== 1 || card.scrollTop > 0 || dy < -10 ||
            (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy))) cancel();   // pinch, scrolled, swiping up, or horizontal
    }, { passive: true });

    imageModal.addEventListener('touchend', e => {
        if (!live) return;
        const c = card;
        cancel();
        const t = e.changedTouches[0];
        const dx = t.clientX - x0;
        const dy = t.clientY - y0;
        if (c.scrollTop > 0) return;
        if (dy < CLOSE_DISTANCE || Math.abs(dx) > H_LIMIT || dy < Math.abs(dx) * 1.5) return;
        if (detailActions.querySelector(':disabled')) return;     // a download / Lock + Home set is still running
        closeLightbox();                                          // existing path: history.back() or direct-link close
    }, { passive: true });

    imageModal.addEventListener('touchcancel', cancel, { passive: true });
})();

document.addEventListener('keydown', function (e) {
    if (lightboxOpen()) {
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') stepLightbox(-1);
        else if (e.key === 'ArrowRight') stepLightbox(1);
        else if (e.key === 'Tab') trapFocus(e);
    } else if (e.key === 'Escape' && uploadDetails && uploadDetails.open) {
        uploadDetails.open = false;
    }
});
/* ---------- search + navigation ----------
   The search box is a real <form>: clicking "Search", pressing Enter and the phone keyboard's
   "search" key all fire ONE submit event, handled here. Nothing here touches the theme or the
   language (they live in <html> attributes + localStorage and are never reset by a search). */

function runSearch(raw) {
    const query = cleanSearchTerm(raw);
    if (!query) {
        showToast(t('enter_keyword'), true);
        searchInput.focus();
        return;
    }
    searchInput.value = query;           // show the cleaned keyword (extra spaces removed)
    searchInput.blur();                  // closes the on-screen keyboard on phones
    fetchWallpapers(query, { toTop: true });   // saves the view you are leaving first, then scrolls to top (or restores)

}

searchForm.addEventListener('submit', e => {
    e.preventDefault();
    runSearch(searchInput.value);
});

// Emptying the box (backspace or the "x" inside the field) leaves the search and shows the normal wallpapers again.
searchInput.addEventListener('input', () => {
    if (searchInput.value.trim() === '' && currentView === 'search') showHome();
});

function quickSearch(keyword) { runSearch(keyword); }

$('.nav-links').addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    if (link.dataset.search) {
        e.preventDefault();
        quickSearch(link.dataset.search);          // data-search stays English: it is the Unsplash keyword
    } else if (link.dataset.nav === 'home') {
        e.preventDefault();
        showHome();
    } else if (link.dataset.nav === 'favorites') {
        e.preventDefault();
        showFavoritesPage();
    }
});

/* ---------- contact form ---------- */

const usernameInput = $('#usernameInput');
const messageInput = $('#messageInput');
const sendBtn = $('#sendBtn');

sendBtn.addEventListener('click', async () => {
    const username = usernameInput.value.trim();
    const text = messageInput.value.trim();

    if (!username || !text) {
        showToast(t('fill_contact'), true);
        return;
    }

    sendBtn.disabled = true;
    try {
        const response = await fetch('/api/send-message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, text })
        });

        if (response.ok) {
            showToast(t('contact_ok'));
            usernameInput.value = '';
            messageInput.value = '';
        } else {
            const err = await response.json().catch(() => ({}));
            showToast(typeof err.detail === 'string' ? err.detail : t('contact_err'), true);
        }
    } catch (error) {
        console.error('Error', error);
        showToast(t('server_err'), true);
    } finally {
        sendBtn.disabled = false;
    }
});

/* ---------- wallpaper upload (saved as "pending" until approved in /admin) ---------- */

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;   // convenience only; the server enforces limits too
const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const uploadForm = $('#uploadForm');
const uploadFileInput = $('#uploadFile');
const uploadFileText = $('#uploadFileText');

// Shows the chosen file name, or the translated default hint.
function paintFileText() {
    if (!uploadFileText) return;
    const file = uploadFileInput && uploadFileInput.files && uploadFileInput.files[0];
    uploadFileText.textContent = file ? file.name : t('upload_choose');
}

if (uploadForm) {
    uploadFileInput.addEventListener('change', paintFileText);

    uploadForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const titleInput = $('#uploadTitle');
        const descriptionInput = $('#uploadDescription');
        const submitBtn = $('#uploadSubmitBtn');

        if (!uploadFileInput.files || uploadFileInput.files.length === 0) {
            showToast(t('upload_pick'), true);
            return;
        }
        const file = uploadFileInput.files[0];
        if (!UPLOAD_TYPES.includes(file.type)) {
            showToast(t('upload_type'), true);
            return;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
            showToast(t('upload_big'), true);
            return;
        }

        const formData = new FormData();
        // The fallback title is sent in English on purpose: it is stored on the server, whatever the UI language.
        formData.append('title', titleInput.value.trim() || 'Untitled Wallpaper');
        formData.append('description', descriptionInput.value.trim());
        formData.append('file', file);

        submitBtn.textContent = t('uploading');
        submitBtn.disabled = true;

        try {
            const response = await fetch('/api/upload-wallpaper', { method: 'POST', body: formData });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                throw new Error(typeof err.detail === 'string' ? err.detail : t('upload_fail'));
            }

            uploadForm.reset();
            paintFileText();
            if (uploadDetails) uploadDetails.open = false;
            showToast(t('upload_ok'));
        } catch (error) {
            console.error('Upload error:', error);
            showToast(error.message || t('upload_generic'), true);
        } finally {
            submitBtn.textContent = t('upload_submit');
            submitBtn.disabled = false;
        }
    });
}

/* ---------- favorites ----------
   Kept in memory and mirrored to localStorage. Matching uses photoKey(), so a favorite still
   shows its heart when the same photo comes back from Unsplash with a different URL. */

const FAVORITES_KEY = 'greenWingsFavorites';

function readFavorites() {
    try {
        const raw = JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
        return raw.map(normalizeItem).filter(Boolean);
    } catch { return []; }
}

let favorites = readFavorites();
let favoriteKeys = new Set(favorites.map(f => photoKey(f.imageUrl)));

function saveFavorites(list) {
    favorites = list;
    favoriteKeys = new Set(list.map(f => photoKey(f.imageUrl)));
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch {
        showToast(t('fav_storage'), true);
    }
}

function toggleFavorite(imageSrc) {
    const key = photoKey(imageSrc);
    const list = [...favorites];
    const index = list.findIndex(f => photoKey(f.imageUrl) === key);
    let addedMeta = null;

    if (index === -1) {
        const meta = wallpaperRegistry.get(imageSrc) || normalizeItem(imageSrc);
        if (meta) { list.push(meta); addedMeta = meta; }
    } else {
        list.splice(index, 1);
    }
    saveFavorites(list);

    // auth.js listens: signed-in visitors get the change written to their account. Guests: nothing happens.
    if (index !== -1 || addedMeta) {
        document.dispatchEvent(new CustomEvent('gw:favtoggle', { detail: { key, added: !!addedMeta, meta: addedMeta } }));
    }

    if (lightboxOpen()) paintDetailFavorite();

    if (currentView === 'favorites') showFavoritesPage(null);
    else updateFavoriteButtons();
}

// Cheap: the heart only changes when the state changed; the aria-label also follows the language.
function updateFavoriteButtons() {
    document.querySelectorAll('.favorite-btn').forEach(btn => {
        if (!btn.querySelector('svg')) btn.replaceChildren(makeIcon('heart'));
        const isFav = favoriteKeys.has(photoKey(btn.getAttribute('data-src')));
        const label = t(isFav ? 'fav_remove' : 'fav_add');
        if (btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
        if (btn.getAttribute('aria-pressed') === String(isFav)) return;
        btn.classList.toggle('is-favorite', isFav);
        btn.setAttribute('aria-pressed', String(isFav));   // the heart fill is done in CSS now
    });
}
// ---- hooks for the optional account module (static/js/auth.js) ----
window.GW_FAV = {
    all: () => favorites.map(f => ({ ...f })),
    key: photoKey,
    // Replaces the whole list (used after a login merge or a cloud refresh). Does not fire 'gw:favtoggle'.
    replace(list) {
        saveFavorites((Array.isArray(list) ? list : []).map(normalizeItem).filter(Boolean));
        if (lightboxOpen()) paintDetailFavorite();
        if (currentView === 'favorites') showFavoritesPage(null);
        else updateFavoriteButtons();
    }
};

document.addEventListener('click', function (event) {
    const btn = event.target.closest('.favorite-btn, .detail-fav-btn');   // was only .favorite-btn
    if (!btn) return;
    event.stopPropagation();

    const imgSrc = btn.getAttribute('data-src');
    if (imgSrc) {
        toggleFavorite(imgSrc);
    }
});

/* ---------- theme (Dark / Light) ----------
   - The whole theme is the data-theme attribute on <html>; style_23.css swaps CSS variables under it,
     so a toggle repaints without touching the DOM or re-rendering any card.
   - theme-init.js (in <head>) applies the saved theme before the first paint; this code takes over from there.
   - The preference lives in localStorage under 'greenWingsTheme' ('dark' | 'light'). Dark is the default.
   - The button label/tooltip are translated, so applyLanguage() calls paintThemeButton() too. */

const THEME_KEY = 'greenWingsTheme';
const THEMES = ['dark', 'light'];
const THEME_COLORS = { dark: '#0a0a0a', light: '#f4f7f5' };   // browser UI colour on phones (<meta name="theme-color">)

function loadTheme() {
    try {
        const v = localStorage.getItem(THEME_KEY);
        if (THEMES.includes(v)) return v;
    } catch { /* storage unavailable */ }
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

let theme = loadTheme();
let themeFadeTimer = null;

// Label + tooltip describe the ACTION (what a click will do), in the current language.
function paintThemeButton() {
    if (!themeToggle) return;
    const label = t(theme === 'dark' ? 'theme_to_light' : 'theme_to_dark');
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
}

function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[theme]);
    paintThemeButton();
}

function setTheme(next) {
    if (!THEMES.includes(next) || next === theme) return;
    theme = next;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable: works until reload */ }

    // A short colour fade, only while switching (see the .theme-fade block at the end of style_23.css).
    const root = document.documentElement;
    root.classList.add('theme-fade');
    applyTheme();
    clearTimeout(themeFadeTimer);
    themeFadeTimer = setTimeout(() => root.classList.remove('theme-fade'), 300);
}

if (themeToggle) {
    themeToggle.addEventListener('click', () => setTheme(theme === 'dark' ? 'light' : 'dark'));
}

/* ---------- language switcher (EN | AR) ---------- */

function paintLangButtons() {
    document.querySelectorAll('.lang-btn').forEach(b => {
        const on = b.dataset.lang === lang;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
    });
}

// Applies the current `lang` to the whole page: direction, static texts, titles, dynamic cards.
function applyLanguage() {
    const root = document.documentElement;
    root.lang = lang;
    clearSnapshots();                  // saved views contain text in the old language
    root.dir = RTL_LANGS.has(lang) ? 'rtl' : 'ltr';

    applyI18n(document);               // also re-translates the search placeholder, its aria-label, the button text, the card tooltips, the pill labels and the color swatch labels / tooltips
    paintLangButtons();
    paintThemeButton();                // the theme button's label follows the language
    paintFileText();
    paintTitles();
    paintCategories();                 // pill widths change with the language: keep the active pill centred
    paintFeatured()
    document.querySelectorAll('.attribution').forEach(fillAttribution);
    syncFilters();
    updateFavoriteButtons();
    if (lightboxOpen()) renderDetailInfo();
    if (currentView === 'favorites') showFavoritesPage(null);   // re-render: favorites are local, no network needed
    document.dispatchEvent(new CustomEvent('gw:langchange', { detail: { lang } }));
}

async function setLanguage(next) {
    if (!LANGS.includes(next) || next === lang) return;
    if (!(await loadPack(next))) { showToast(t('server_err'), true); paintLangButtons(); return; }
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage unavailable: works until reload */ }
    applyLanguage();
}

const langSelect = $('#langSelect');                         // put next to the other DOM references
function paintLangButtons() { if (langSelect) langSelect.value = lang; }   // replaces the old function
if (langSelect) langSelect.addEventListener('change', () => setLanguage(langSelect.value));

// Keep several open tabs in sync (favorites + language + theme).
window.addEventListener('storage', e => {
    if (e.key === LANG_KEY) {
        const next = loadLang();
         if (next !== lang) loadPack(next).then(ok => { if (ok) { lang = next; applyLanguage(); } });
    } else if (e.key === THEME_KEY) {
        const next = loadTheme();
        if (next !== theme) { theme = next; applyTheme(); }
    } else if (e.key === FAVORITES_KEY) {
        favorites = readFavorites();
        favoriteKeys = new Set(favorites.map(f => photoKey(f.imageUrl)));
        if (currentView === 'favorites') showFavoritesPage(null);
        else updateFavoriteButtons();
    }
});

/* ---------- back to top ----------
   IntersectionObserver on an invisible marker instead of a scroll listener:
   no JavaScript runs while the page is scrolling. */

const topBtn = $('#backToTop');
const topSentinel = $('#top-sentinel');
if (topBtn) {
    if (topSentinel && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            topBtn.classList.toggle('show', !entry.isIntersecting && entry.boundingClientRect.top < 0);
        }).observe(topSentinel);
    } else {
        window.addEventListener('scroll', () => {
            topBtn.classList.toggle('show', window.scrollY > 400);
        }, { passive: true });
    }
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0 }));
}
/* ---------- Wallpaper of the Day ----------
   - GET /api/wallpaper-of-the-day returns either an uploaded wallpaper (same fields as /api/wallpapers) or an
     Unsplash photo (same fields as /api/photos). They go through uploadMeta() / normalizeItem(), so the meta
     object is IDENTICAL to a grid card's: it is put into wallpaperRegistry and opened with showDetail(), so the
     lightbox, Smart Blur, screen-resolution download, share link and favorites all work unchanged.
   - Zero layout shift: #wotd-card has a fixed height in CSS and is visible (as an empty block) from the first
     paint. The blurred placeholder (lqip / blur_hash) is shown at once and removed when the sharp image is ready.
   - Hidden (not removed) outside the home view; hidden for good if the first request fails. */

const WOTD_URL = '/api/wallpaper-of-the-day';
const WOTD_WIDTHS = [480, 660, 800, 1200, 1600];
const WOTD_SIZES = '(max-width: 650px) calc(100vw - 43px), (max-width: 1700px) 100vw, 1700px';
const utcDay = () => new Date().toISOString().slice(0, 10);

function syncFeaturedVisibility() {
    if (wotdSection) wotdSection.hidden = currentView !== 'home' || featuredFailed;
}

// Builds the card from featuredMeta. Also re-run on a language change (the card is tiny and the image is cached).
function paintFeatured() {
    if (!wotdCard || !featuredMeta) return;
    const meta = featuredMeta;
    const title = meta.title || t('wp_default');
    wallpaperRegistry.set(meta.imageUrl, meta);

    wotdCard.style.backgroundColor = /^#[0-9a-f]{3,8}$/i.test(meta.color || '') ? meta.color : '';

       // Reuse the server-rendered image if it shows the same wallpaper.
    let img = wotdCard.querySelector('img.wotd-img');
    if (!img || img.dataset.key !== meta.imageUrl) {
        const aboveFold = currentView === 'home';
        img = document.createElement('img');
        img.className = 'wotd-img';
        img.alt = '';
        img.dataset.key = meta.imageUrl;
        applyImageCors(img, meta.thumbUrl || meta.imageUrl);   // before srcset / src
        img.decoding = 'async';
        img.loading = aboveFold ? 'eager' : 'lazy';
        if (aboveFold) img.setAttribute('fetchpriority', 'high');
        if (meta.rawUrl) {
            const banner = w => sizedUrl(meta.rawUrl, { w, q: 70, fm: 'webp', fit: 'max' });
            img.sizes = WOTD_SIZES;
            img.srcset = WOTD_WIDTHS.map(w => `${banner(w)} ${w}w`).join(', ');
            img.src = banner(800);
        } else {
            img.src = meta.thumbUrl || meta.imageUrl;
        }
    }

    const loaded = img.complete && img.naturalWidth > 0;
    const placeholderUrl = loaded ? '' : placeholderFor(meta);
    let placeholder = null;
    if (placeholderUrl) {
        placeholder = document.createElement('div');
        placeholder.className = 'card-lqip';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.style.backgroundImage = `url("${placeholderUrl}")`;
    }
    revealWhenLoaded(img, placeholder);
    
    const scrim = document.createElement('div');
    scrim.className = 'wotd-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    const badge = document.createElement('span');
    badge.className = 'wotd-badge';
    const badgeText = document.createElement('span');
    badgeText.dataset.i18n = 'wotd_title';
    badgeText.textContent = t('wotd_title');
    badge.append(makeIcon('star'), badgeText);

    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'wotd-open';
    const label = t('wotd_open_aria', { title: '\u2068' + title + '\u2069' });
    open.setAttribute('aria-label', label);
    open.title = label;

    const favBtn = document.createElement('button');  // the global .favorite-btn handler does the rest
    favBtn.type = 'button';
    favBtn.className = 'favorite-btn';
    favBtn.setAttribute('data-src', meta.imageUrl);
    favBtn.setAttribute('aria-label', t('fav_add'));
    favBtn.setAttribute('aria-pressed', 'false');
    favBtn.append(makeIcon('heart'));

    const titleEl = document.createElement('div');
    titleEl.className = 'wotd-title';
    titleEl.dir = 'auto';                              // Latin titles stay tidy inside Arabic pages
    titleEl.textContent = title;

    const credit = buildSubtitle(meta);                // "Photo by <name> on Unsplash" (linked) or the upload text
    credit.classList.add('wotd-credit');

    const text = document.createElement('div');
    text.className = 'wotd-text';
    text.append(titleEl, credit);

    const cta = document.createElement('span');
    cta.className = 'wotd-cta';
    cta.setAttribute('aria-hidden', 'true');
    cta.dataset.i18n = 'wotd_view';
    cta.textContent = t('wotd_view');

    const body = document.createElement('div');
    body.className = 'wotd-body';
    body.append(text, cta);

    wotdCard.replaceChildren(...[placeholder, img, scrim, badge, open, favBtn, body].filter(Boolean));
    wotdSection.removeAttribute('aria-busy');
    updateFavoriteButtons();
}

async function loadFeatured() {
    if (!wotdCard) return;
    try {
        const response = await fetch(WOTD_URL);
        if (!response.ok) throw new Error(String(response.status));
        const data = await response.json();
        const meta = data && data.urls ? normalizeItem(data) : data && data.image_url ? uploadMeta(data) : null;
        if (!meta) throw new Error('Unexpected payload');
        featuredMeta = meta;
        featuredDay = typeof data.date === 'string' ? data.date : utcDay();
        featuredFailed = false;
        paintFeatured();
    } catch (error) {
        console.warn('Wallpaper of the Day unavailable:', error);
        if (!featuredMeta) featuredFailed = true;      // a failed REFRESH keeps yesterday's card instead
    } finally {
        syncFeaturedVisibility();
    }
}

if (wotdCard) {
    wotdCard.addEventListener('click', e => {
        if (!featuredMeta || !e.target.closest('.wotd-open')) return;
        showDetail([featuredMeta], 0, true);           // Unsplash photos get ?photo=ID (shareable); uploads keep the URL
    });
}

// A tab left open across UTC midnight picks up the new wallpaper when it becomes visible again.
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && featuredMeta && featuredDay !== utcDay()) loadFeatured();
});

/* ---------- footer: About + Privacy modals ----------
   Native <dialog> + showModal(): the browser provides the focus trap, Escape, ::backdrop and an inert page behind it.
   The texts are static markup with data-i18n, so applyLanguage() translates them (and RTL flips) with no extra code.
   No innerHTML, no inline handlers. */

const INFO_DIALOGS = { about: $('#aboutDialog'), privacy: $('#privacyDialog'), impressum: $('#impressumDialog') };
let infoOpener = null;                                   // the button to give focus back to on close

function openInfo(name) {
    const dlg = INFO_DIALOGS[name];
    if (!dlg || dlg.open || typeof dlg.showModal !== 'function') return;
    if (uploadDetails) uploadDetails.open = false;
    infoOpener = document.activeElement;
    document.documentElement.classList.add('info-lock');
    dlg.showModal();
    const body = dlg.querySelector('.info-body');
    if (body) body.scrollTop = 0;
}

Object.values(INFO_DIALOGS).forEach(dlg => {
    if (!dlg) return;
    // Close on a click on the dark backdrop, but not when a text selection merely ends there.
    let pressedBackdrop = false;
    dlg.addEventListener('pointerdown', e => { pressedBackdrop = e.target === dlg; });
    dlg.addEventListener('click', e => { if (e.target === dlg && pressedBackdrop) dlg.close(); });
    dlg.addEventListener('close', () => {                // fires for Escape, buttons and backdrop alike
        // Another modal may still be open underneath (e.g. Privacy opened from inside the sign-in dialog):
        // keep the page scroll-locked until the LAST one closes.
        if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('info-lock');
        if (infoOpener && infoOpener.isConnected) infoOpener.focus();
        infoOpener = null;
    });
});

document.addEventListener('click', e => {
    const opener = e.target.closest('[data-info-open]');
    if (opener) { openInfo(opener.dataset.infoOpen); return; }
    const closer = e.target.closest('[data-info-close]');
    if (closer) {
        const dlg = closer.closest('dialog');
        if (dlg) dlg.close();
    }
});

/* ---------- init ---------- */

(async function init() {
    if (!(await loadPack(lang))) lang = 'en';                // saved language unavailable: fall back to English
    applyTheme();
    applyLanguage();
    paintOrientation();
    initStaticCards();
    updateFavoriteButtons();
    loadUploadedWallpapers();
    loadFeatured();
    applyUrlState(true);
    const infoName = new URLSearchParams(location.search).get('info');     // /?info=privacy
    if (infoName && INFO_DIALOGS[infoName]) openInfo(infoName);
    if (currentView === 'home') loadHomeMix();
})();

/* ---------- PWA: service worker ---------- */

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => { /* blocked / unsupported: the site works normally */ });
    });
}




/* ---------- AI Studio (module loads on the first click only) ---------- */
window.GW_openWallpaper = meta => {
    wallpaperRegistry.set(meta.imageUrl, meta);
    history.pushState({ lb: 1 }, '', location.href);      // Back closes the preview
    showDetail([meta], 0, false);
};
document.addEventListener('click', e => {
    if (!e.target.closest('[data-ai-open]')) return;
    e.preventDefault();
    import('/static/js/ai-studio.js?v1').then(m => m.openStudio())
        .catch(err => { console.error(err); showToast(t('err_generic'), true); });
});
