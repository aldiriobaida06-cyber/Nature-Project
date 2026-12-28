"""Run from the folder that holds main.py:  python apply_ai_studio.py
Edits your files only if EVERY anchor is found. Commit first."""
import json, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KEYS = "nav navShort title label ph forest mountains ocean amoled go busy short limit full error left open by".split()
T = {
 "en": "AI Studio|AI|AI Studio|Describe your wallpaper|A foggy valley at sunrise|Misty Forest|Minimalist Mountains|Calm Ocean|Dark AMOLED|Generate|Creating your wallpaper…|Write at least 3 characters.|You have used today’s generations. Try again tomorrow.|AI Studio is fully booked. Try again tomorrow.|The image could not be created. Please try again.|Generations left: {n}|Open preview|Created with AI Studio",
 "de": "KI-Studio|KI|KI-Studio|Beschreibe dein Wallpaper|Ein nebliges Tal bei Sonnenaufgang|Nebelwald|Minimalistische Berge|Ruhiger Ozean|Dunkles AMOLED|Erstellen|Dein Wallpaper wird erstellt…|Gib mindestens 3 Zeichen ein.|Dein Tageskontingent ist aufgebraucht. Versuche es morgen wieder.|Das KI-Studio ist ausgelastet. Versuche es morgen wieder.|Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.|Verbleibend: {n}|Vorschau öffnen|Mit dem KI-Studio erstellt",
 "es": "Estudio IA|IA|Estudio IA|Describe tu fondo|Un valle con niebla al amanecer|Bosque brumoso|Montañas minimalistas|Océano en calma|AMOLED oscuro|Generar|Creando tu fondo…|Escribe al menos 3 caracteres.|Has usado tus generaciones de hoy. Vuelve mañana.|El Estudio IA está completo. Vuelve mañana.|No se pudo crear la imagen. Inténtalo de nuevo.|Generaciones restantes: {n}|Abrir vista previa|Creado con Estudio IA",
 "fr": "Studio IA|IA|Studio IA|Décrivez votre fond d’écran|Une vallée brumeuse au lever du soleil|Forêt brumeuse|Montagnes minimalistes|Océan calme|AMOLED sombre|Générer|Création de votre fond d’écran…|Saisissez au moins 3 caractères.|Vous avez utilisé vos créations du jour. Revenez demain.|Le Studio IA est complet. Revenez demain.|L’image n’a pas pu être créée. Veuillez réessayer.|Créations restantes : {n}|Ouvrir l’aperçu|Créé avec Studio IA",
 "nl": "AI-studio|AI|AI-studio|Beschrijf je achtergrond|Een mistige vallei bij zonsopgang|Mistig bos|Minimalistische bergen|Kalme oceaan|Donker AMOLED|Genereren|Je achtergrond wordt gemaakt…|Typ minstens 3 tekens.|Je hebt je generaties van vandaag gebruikt. Probeer het morgen weer.|De AI-studio zit vol. Probeer het morgen weer.|De afbeelding kon niet worden gemaakt. Probeer het opnieuw.|Resterend: {n}|Voorbeeld openen|Gemaakt met AI-studio",
 "ar": "استوديو الذكاء الاصطناعي|الذكاء|استوديو الذكاء الاصطناعي|صف خلفيتك|وادٍ يغمره الضباب عند الشروق|غابة ضبابية|جبال بسيطة|محيط هادئ|AMOLED داكن|إنشاء|جارٍ إنشاء خلفيتك…|اكتب 3 أحرف على الأقل.|استنفدت محاولات اليوم. حاول مجددًا غدًا.|الاستوديو ممتلئ. حاول مجددًا غدًا.|تعذّر إنشاء الصورة. حاول مرة أخرى.|المحاولات المتبقية: {n}|فتح المعاينة|أُنشئت في استوديو الذكاء الاصطناعي",
}
HOOK = """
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
"""
BUTTON = """
        <a href="#ai-studio" data-ai-open aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>
            <span class="gs-nav-full" data-i18n="ai_nav">AI Studio</span>
            <span class="gs-nav-short" data-i18n="ai_navShort">AI</span>
        </a>"""

def find(name):
    hits = [p for p in Path(".").rglob(name) if HERE not in p.resolve().parents and "node_modules" not in p.parts and ".venv" not in p.parts]
    if len(hits) != 1:
        sys.exit(f"Expected exactly one {name}, found {len(hits)}. Nothing changed.")
    return hits[0]

out, crlf = {}, {}
def read(path):
    raw = path.read_bytes().decode("utf-8")
    crlf[path] = "\r\n" in raw
    return raw.replace("\r\n", "\n")

def sub(text, pattern, repl, label):
    new, n = re.subn(pattern, lambda m: repl(m.group(0)), text)
    if n != 1:
        sys.exit(f"Anchor '{label}' matched {n} times. Nothing changed.")
    return new

values = {lang: {"ai_" + k: v for k, v in zip(KEYS, s.split("|"), strict=True)} for lang, s in T.items()}
main, js = find("main.py"), find("script.js")
html = find("27_index_all_concepts_CSS.html")

s = read(main)
if "ai_wallpaper" in s:
    sys.exit("Already applied.")
out[main] = sub(s, r"# ---- visitor endpoints\n", lambda m:
    "from ai_wallpaper import build_router\n"
    "app.include_router(build_router(lambda r: rate_key(get_client_ip(r))))\n\n" + m, "main.py routes")

s = read(js)
en = "".join(f"        {k}: {json.dumps(v, ensure_ascii=False)},\n" for k, v in values["en"].items())
s = sub(s, r' +auth_signin: "Sign In",\n', lambda m: en + m, "English keys")
s = sub(s, r"detailActions\.append\(makeDetailFavButton\(meta\)\);", lambda m: "if (!meta.ai) " + m, "favorite button")
s = sub(s, r"\.json\?v9`", lambda m: ".json?v10`", "i18n version")
out[js] = s + HOOK

s = read(html)
s = sub(s, r'data-gs-label="navShort">[^<]*</span>\s*</a>', lambda m: m + BUTTON, "Gradient Studio link")
out[html] = sub(s, r"script\.js\?v35", lambda m: "script.js?v36", "script version")

for lang in ("ar", "de", "es", "fr", "nl"):
    path = find(f"i18n/{lang}.json")
    body = read(path).rstrip()
    extra = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in values[lang].items())
    out[path] = body[:-1].rstrip() + ",\n" + extra + "\n}\n"
    json.loads(out[path])

for path, text in out.items():
    path.write_bytes((text.replace("\n", "\r\n") if crlf[path] else text).encode("utf-8"))
static = js.parent.parent
(static / "css").mkdir(exist_ok=True)
shutil.copy(HERE / "ai_wallpaper.py", main.parent)
shutil.copy(HERE / "ai-studio.js", js.parent)
shutil.copy(HERE / "ai-studio.css", static / "css")
print("Done. Add CF_ACCOUNT_ID and CF_API_TOKEN to your environment, and bump the cache version in sw.js.")
