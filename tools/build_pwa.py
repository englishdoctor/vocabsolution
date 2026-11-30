"""Prepares the Vocabsolution web app (pwa/) for deployment.

    python3 -I tools/build_pwa.py [path/to/android-app-repo]

1. With the Android app repository given, copies its book content and fonts, so both apps share
   one source. Without it, the content already in content/ and fonts/ is used.
2. Draws the app icons from the launcher icon shapes.
3. Writes pwa/sw.js with the list of files to cache and a version hash, so every
   change reaches installed apps on their next start.
"""
import hashlib
import json
import os
import shutil

from PIL import Image, ImageDraw

import sys

PWA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANDROID = sys.argv[1] if len(sys.argv) > 1 else None

NAVY = (13, 44, 84)
GOLD = (242, 169, 0)


def copy_tree(src, dst, ext):
    os.makedirs(dst, exist_ok=True)
    for f in sorted(os.listdir(src)):
        if f.endswith(ext):
            shutil.copyfile(os.path.join(src, f), os.path.join(dst, f))


def draw_icon(size, content_scale, rounded):
    """The launcher icon (ic_launcher_foreground.xml, a 108-unit canvas) on a navy tile."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=NAVY)
    else:
        d.rectangle([0, 0, s, s], fill=NAVY)
    k = s * content_scale / 60  # the glyphs span about 60 units of the 108-unit canvas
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
    draw_icon(512, 0.68, False).save(os.path.join(out, "maskable-512.png"))  # content inside the 80% safe circle
    draw_icon(180, 0.85, False).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))


def service_worker():
    files = ["./", "index.html", "manifest.webmanifest"]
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
        copy_tree(os.path.join(ANDROID, "app/src/main/assets/content"), os.path.join(PWA, "content"), ".json")
        copy_tree(os.path.join(ANDROID, "app/src/main/res/font"), os.path.join(PWA, "fonts"), ".ttf")
    icons()
    service_worker()
