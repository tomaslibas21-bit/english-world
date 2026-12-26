"""Puts the built sample page (`npx vite build --config tools/real/sample.config.ts`) and what it loads into one folder,
ready to publish: python3 pack_page.py OUT. The shapes go along as text (base64), which every host serves."""
import base64, glob, json, os, re, shutil, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); O = sys.argv[1]; os.makedirs(O + "/real", exist_ok=True); os.makedirs(O + "/voice", exist_ok=True)
for f in glob.glob(O + "/assets/*"): os.remove(f)
shutil.copytree(R + "/dist-real/assets", O + "/assets", dirs_exist_ok=True); h = open(R + "/dist-real/real-page.html").read(); open(O + "/index.html", "w").write(h)
for f in glob.glob(O + "/real/*"): os.remove(f)
for f in glob.glob(R + "/public/real/*"):
    n = os.path.basename(f)
    if n.endswith(".bin"): json.dump({"data": base64.b64encode(open(f, "rb").read()).decode()}, open(f"{O}/real/{n[:-4]}.json", "w"))
    else: shutil.copy(f, O + "/real/")
for f in glob.glob(R + "/tools/real/voice/*.mp3"): shutil.copy(f, O + "/voice/")
t = 0
for d, _, fs in os.walk(O):
    for f in fs: s = os.path.getsize(os.path.join(d, f)); t += s; print(os.path.relpath(os.path.join(d, f), O), s)
print("total", t)
