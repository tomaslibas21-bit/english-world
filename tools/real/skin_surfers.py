"""Skin of the surf lesson's people, after surfers.py: python3 skin_surfers.py work-dir out-dir (runs skin_hero.py for each)"""
import subprocess, sys, os, numpy as np; from PIL import Image
W, OUT = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__))
for who in ("man", "woman", "coach"):
    d = f"{W}/sk-{who}"; os.makedirs(d, exist_ok=True); g = "man" if who == "man" else "woman"
    if not os.path.exists(f"{d}/{g}-skin.webp") or "again" in sys.argv: subprocess.run([sys.executable, f"{here}/skin_hero.py", f"{W}/{who}.npz", d, "1536"], check=True, stdout=subprocess.DEVNULL)
    a = np.asarray(Image.open(f"{d}/{g}-skin.webp").convert("RGB")).astype(float) / 255
    if who == "coach": a = np.clip(a, 0, 1) ** np.array([1.02, 1.12, 1.22]) * np.array([.88, .835, .80])  # (her brown skin, #a8734b in the light)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f"{OUT}/surf-{who}.webp", quality=76, method=6)
    if who != "woman": Image.open(f"{d}/{g}-skin-h.webp").convert("L").resize((768, 768), Image.LANCZOS).save(f"{OUT}/surf-h{'-m' if who == 'man' else '-w'}.webp", quality=42, method=6)
