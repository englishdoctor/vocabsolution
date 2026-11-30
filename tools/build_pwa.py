"""Prepares the Vocabsolution web app for GitHub Pages.

    VOCAB_LOCK_KEY=<key> python3 -I tools/build_pwa.py path/to/android-app-repo

1. Reads the book content from the Android app repository (the one source for both apps).
2. Writes content/free.json: the free part (see FREE in js/access.js) plus the names and counts
   the free version shows on locked rows. Only this file is readable without buying.
3. Encrypts the whole content with AES-256-GCM into locked.enc.json. The key is never committed:
   it lives in Firestore (vocab_content/key, readable only by enrolled buyers and admins) and is
   given to the admin once as the setup link. Pass the same key on every rebuild
   (VOCAB_LOCK_KEY, or a file named by VOCAB_LOCK_KEY_FILE); without one a new key is made and
   the setup link must be opened again.
4. Copies the fonts, draws the icons and writes sw.js with a new version.

Without the Android path only steps 4 runs (icons, fonts already present, sw.js).
"""
import base64
import hashlib
import json
import os
import re
import secrets
import shutil
import sys

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageDraw

PWA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANDROID = sys.argv[1] if len(sys.argv) > 1 else None
SITE = "https://englishdoctor.github.io/vocabsolution/"

NAVY = (13, 44, 84)
GOLD = (242, 169, 0)

FILES = {
    "suffixes": "suffixes", "prefixes": "prefixes", "analyses": "word_analysis", "multiplying": "multiplying_words",
    "roots": "root_families", "hooks": "memory_hooks", "pairs": "confused_pairs", "synAnts": "synonyms_antonyms",
    "oneWords": "one_word", "mcqs": "mcq", "collocations": "collocations", "collocationMistakes": "collocation_mistakes",
    "listeningWords": "listening_words", "mapWords": "map_words", "numberTips": "number_tips", "spellingTraps": "spelling_traps",
    "signposts": "signposts", "passages": "reading_passages", "paraphrases": "paraphrases", "writing": "writing",
}


def b64u(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def read_free_config():
    """FREE from js/access.js (a plain object literal) as a dict."""
    src = open(os.path.join(PWA, "js/access.js"), encoding="utf-8").read()
    m = re.search(r"export const FREE = (\{.*?\n\});", src, re.S)
    obj = re.sub(r"//[^\n]*", "", m.group(1))
    obj = obj.replace("'", '"')
    obj = re.sub(r"([{,]\s*)([A-Za-z_]\w*)(\s*:)", r'\1"\2"\3', obj)
    obj = re.sub(r",(\s*[}\]])", r"\1", obj)
    return json.loads(obj)


def load_content(android):
    base = os.path.join(android, "app/src/main/assets/content")
    return {k: json.load(open(os.path.join(base, f + ".json"), encoding="utf-8")) for k, f in FILES.items()}


def free_part(full, free):
    out = {k: [] for k in FILES}
    hooks = set(free["hooks"])
    out["hooks"] = [h if h["id"] in hooks else {"id": h["id"], "order": h["order"], "word": h["word"], "stub": True} for h in full["hooks"]]
    roots = []
    for f in full["roots"]:
        words = free["roots"].get(f["id"])
        count = len(f["rootPlusSuffix"]) + len(f["prefixPlusRoot"])
        if words:
            keep = set(words)
            roots.append({**f, "count": count, "rootPlusSuffix": [w for w in f["rootPlusSuffix"] if w["word"] in keep],
                          "prefixPlusRoot": [w for w in f["prefixPlusRoot"] if w["word"] in keep]})
        else:
            roots.append({"id": f["id"], "root": f["root"], "count": count, "rootPlusSuffix": [], "prefixPlusRoot": [], "stub": True})
    out["roots"] = roots
    paras = set(free["paraphrases"])
    out["paraphrases"] = [p for p in full["paraphrases"] if p["id"] in paras]
    topics = {}
    for p in full["paraphrases"]:
        t = topics.setdefault(p["topicNo"], {"topicNo": p["topicNo"], "topicEn": p["topicEn"], "topicBn": p["topicBn"], "count": 0})
        t["count"] += 1
    out["paraTopics"] = [topics[k] for k in sorted(topics)]
    sections = []
    for s in full["writing"]["sections"]:
        rows = free["writing"].get(s["id"])
        if rows:
            sections.append({**s, "count": len(s["rows"]), "rows": [s["rows"][i] for i in rows]})
    out["writing"] = {"sections": sections, "topicVocab": []}
    return out


def get_key():
    k = os.environ.get("VOCAB_LOCK_KEY")
    path = os.environ.get("VOCAB_LOCK_KEY_FILE")
    if not k and path and os.path.exists(path):
        k = open(path).read().strip()
    if k:
        return k, False
    k = b64u(secrets.token_bytes(32))
    if path:
        with open(path, "w") as fh:
            fh.write(k)
    return k, True


def encrypt(full, key):
    raw = base64.urlsafe_b64decode(key + "=" * (-len(key) % 4))
    iv = secrets.token_bytes(12)
    ct = AESGCM(raw).encrypt(iv, json.dumps(full, ensure_ascii=False, separators=(",", ":")).encode(), None)
    kid = hashlib.sha256(raw).hexdigest()[:12]
    return {"v": 1, "kid": kid, "iv": b64u(iv), "ct": base64.b64encode(ct).decode()}


def build_content(android):
    full = load_content(android)
    free = read_free_config()
    os.makedirs(os.path.join(PWA, "content"), exist_ok=True)
    for f in os.listdir(os.path.join(PWA, "content")):  # never publish the plain full files
        if f != "free.json":
            os.remove(os.path.join(PWA, "content", f))
    with open(os.path.join(PWA, "content/free.json"), "w", encoding="utf-8") as fh:
        json.dump(free_part(full, free), fh, ensure_ascii=False, separators=(",", ":"))
    key, new = get_key()
    enc = encrypt(full, key)
    with open(os.path.join(PWA, "locked.enc.json"), "w") as fh:
        json.dump(enc, fh)
    print(f"content: free.json + locked.enc.json (key id {enc['kid']})")
    if new:
        print("NEW KEY. Setup link for the admin (keep it private, open it once while signed in as admin):")
        print(f"  {SITE}#/setup/{key}")
    fonts = os.path.join(android, "app/src/main/res/font")
    os.makedirs(os.path.join(PWA, "fonts"), exist_ok=True)
    for f in os.listdir(fonts):
        if f.endswith(".ttf"):
            shutil.copyfile(os.path.join(fonts, f), os.path.join(PWA, "fonts", f))


def draw_icon(size, content_scale, rounded):
    """The launcher icon (ic_launcher_foreground.xml, a 108-unit canvas) on a navy tile."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=NAVY)
    else:
        d.rectangle([0, 0, s, s], fill=NAVY)
    k = s * content_scale / 60
    ox = s / 2 - 54 * k
    oy = s / 2 - 55 * k

    def P(pts):
        return [(ox + x * k, oy + y * k) for x, y in pts]

    d.polygon(P([(33, 34), (42, 34), (54, 66), (66, 34), (75, 34), (58, 76), (50, 76)]), fill="white")
    d.rectangle(P([(40, 80), (68, 84)]), fill=GOLD)
    d.rectangle(P([(36, 26), (42, 32)]), fill=(100, 181, 246))
    d.polygon(P([(48, 32), (51, 26), (54, 32)]), fill=(239, 154, 154))
    cx, cy = ox + 63 * k, oy + 29 * k
    d.ellipse([cx - 3 * k, cy - 3 * k, cx + 3 * k, cy + 3 * k], fill=(129, 199, 132))
    d.polygon(P([(72, 26), (75, 29), (72, 32), (69, 29)]), fill=(206, 147, 216))
    return img.resize((size, size), Image.LANCZOS)


def icons():
    out = os.path.join(PWA, "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192, 0.95, True).save(os.path.join(out, "icon-192.png"))
    draw_icon(512, 0.95, True).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, 0.68, False).save(os.path.join(out, "maskable-512.png"))
    draw_icon(180, 0.85, False).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))


def service_worker():
    files = ["./", "index.html", "manifest.webmanifest", "firebase-config.js", "locked.enc.json"]
    for folder in ("css", "js", "content", "fonts", "icons"):
        for dirpath, _, names in os.walk(os.path.join(PWA, folder)):
            for n in sorted(names):
                files.append(os.path.relpath(os.path.join(dirpath, n), PWA).replace(os.sep, "/"))
    h = hashlib.sha256()
    for f in files[1:]:
        with open(os.path.join(PWA, f), "rb") as fh:
            h.update(f.encode() + fh.read())
    with open(os.path.join(PWA, "sw.template.js"), encoding="utf-8") as fh:
        sw = fh.read()
    sw = sw.replace("'__VERSION__'", json.dumps(h.hexdigest()[:12])).replace("__FILES__", json.dumps(files, indent=1))
    with open(os.path.join(PWA, "sw.js"), "w", encoding="utf-8") as fh:
        fh.write(sw)
    print(f"sw.js: {len(files)} files, version {h.hexdigest()[:12]}")


if __name__ == "__main__":
    if ANDROID:
        build_content(ANDROID)
    icons()
    service_worker()
