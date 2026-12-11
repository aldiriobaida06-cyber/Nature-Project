#!/usr/bin/env python3
"""Merges i18n_additions.json into your language packs.

Usage (from your project folder, next to main.py):
    python merge_i18n.py                 # packs in ./static/i18n
    python merge_i18n.py path/to/i18n    # or give the folder

What it does
  * de        : adds the auth strings and replaces the changed privacy-policy keys (reviewed German text).
  * es/fr/nl/ar: adds the auth strings only. Their OLD privacy keys that are now wrong ("no accounts" ...) are
                 DELETED, so those paragraphs fall back to the new English text until you have them translated
                 (the German version is the legally binding one anyway). The six section headings keep their
                 translation; only the leading number is bumped (5. -> 6. ... 10. -> 11.).
  * English lives inside script.js, not in a JSON file, so the script writes en_translations_snippet.js.
    Paste its content at the END of TRANSLATIONS.en (after the pp_misc line).
  * Every changed pack is backed up first as <name>.json.bak. The JSON is re-written with 2-space indentation.
"""
import json
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
I18N_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("static/i18n")
ADDITIONS = json.loads((HERE / "i18n_additions.json").read_text(encoding="utf-8"))

HEADING_OLD_NUMBER = {"pp_h_img": 5, "pp_h_ext": 6, "pp_h_third": 7, "pp_h_ret": 8, "pp_h_rights": 9, "pp_h_misc": 10}
STALE_KEYS = ("pp_updated", "pp_lead", "pp_local", "pp_db_intro", "pp_third", "pp_ret", "pp_r3", "pp_misc")


def bump_heading(text: str, old_number: int) -> str:
    match = re.match(r"^(\s*)(\d+)(\s*[.)]\s*)", text)
    if match and int(match.group(2)) == old_number:
        return f"{match.group(1)}{old_number + 1}{match.group(3)}{text[match.end():]}"
    return text


def merge(path: Path) -> None:
    lang = path.stem
    add = ADDITIONS.get(lang)
    if add is None:
        print(f"skip   {path.name} (no additions for '{lang}')")
        return
    pack = json.loads(path.read_text(encoding="utf-8"))
    shutil.copy2(path, path.with_name(path.name + ".bak"))
    pack.update(add)

    if "pp_lead" not in add:                       # no reviewed privacy text for this language
        dropped = [k for k in STALE_KEYS if pack.pop(k, None) is not None]
        for key, old in HEADING_OLD_NUMBER.items():
            if isinstance(pack.get(key), str):
                pack[key] = bump_heading(pack[key], old)
        print(f"merged {path.name}: auth strings added, headings renumbered, stale keys dropped: {', '.join(dropped) or 'none'}")
    else:
        print(f"merged {path.name}: auth strings + privacy policy replaced")

    path.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    if not I18N_DIR.is_dir():
        print(f"Folder not found: {I18N_DIR}", file=sys.stderr)
        return 1
    for path in sorted(I18N_DIR.glob("*.json")):
        merge(path)

    lines = [f"        {key}: {json.dumps(value, ensure_ascii=False)}," for key, value in ADDITIONS["en"].items()]
    (HERE / "en_translations_snippet.js").write_text(
        "        // ---- optional account + privacy policy update (paste at the END of TRANSLATIONS.en) ----\n"
        + "\n".join(lines) + "\n",
        encoding="utf-8",
    )
    print("wrote  en_translations_snippet.js  (paste into TRANSLATIONS.en in script.js)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())