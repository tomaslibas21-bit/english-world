"""The two main characters' skin out of their pictures, after hero.py has fitted the heads:
   python3 hero_sheet.py man|woman WORK_DIR(as for hero.py) TARGET_DIR OUT.webp [QUALITY] [WIDTH]          (writes OUT.webp and, for phones, OUT-s.webp, 1024 wide)
   TUNE=DIR: a second go, DIR has our head as it is now, bare, drawn from the pictures' cameras (ours.mjs ... nohair bare): <who>-front.jpg and so on; AGAIN=1: with the last correction, when only the finish has changed"""
import sys, os, json, gzip, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + "/.."]
who, work, target, out = sys.argv[1:5]; qu, wide = int(sys.argv[5]) if len(sys.argv) > 5 else 76, int(sys.argv[6]) if len(sys.argv) > 6 else 1536
import hero_face as HF, skin
raw = gzip.decompress(open(f"{HERE}/../../../public/real/hero-{who}.bin", "rb").read()); n = int.from_bytes(raw[:4], "little"); I = json.loads(raw[4:4 + n]); F = HF.face(who); lids = {}
for side, sd, s in (("left", "l", 1), ("right", "r", -1)):
    f = {**F, **F.get(side, {})}; c, r = np.array(I["eye"][sd]["c"]), I["eye"][sd]["r"] * 1000; t = np.linspace(0, 1, 40); b = f["inner"][1] + (f["outer"][1] - f["inner"][1]) * t; mid = (f["inner"][1] + f["outer"][1]) / 2; x = f["inner"][0] + (f["outer"][0] - f["inner"][0]) * t; up = b + (f["top"][0] - mid) * HF.bow(t, *f["top"][1:]) + .25; lo = b + (f["low"][0] - mid) * HF.bow(t, *f["low"][1:]) + .1; q = np.concatenate([np.stack([x, up], 1), np.stack([x, lo], 1)[::-1]]); z = np.sqrt(np.maximum((r + .4) ** 2 - (q ** 2).sum(1), 30)); lids[side] = (c + np.stack([q[:, 0] * s, q[:, 1], z], 1) / 1000).tolist()
job = dict(head=f"{work}/{who}-head.npz", places=f"{work}/{who}-move-places.npz", cameras=f"{work}/{who}-move-cameras.json", views=[dict(name=v, target=f"{target}/{who}-{v}.png", trust=1.) for v in ("front", "3q", "side")], sheet=dict(eye=I["eye"]["l"]["c"][1], hc=I["hc"], A=1.95, LOW=.170, HIGH=.098, W=2048, H=1536), lids=lids, colour=dict(man=[191, 137, 109], woman=[203, 148, 119])[who], film=f"{HERE}/film.json", keep=.5, out=f"{work}/{who}-sheet.npz")
if os.environ.get("TUNE"): job["tune"] = dict(sheet=job["out"], ours={v: f"{os.environ['TUNE']}/{who}-{v}.jpg" for v in ("front", "3q", "side")}, share=float(os.environ.get("SHARE", .7)))
job.update(json.load(open(f"{HERE}/{who}-points.json")).get("skin", {}) if os.path.exists(f"{HERE}/{who}-points.json") else {})
if os.environ.get("AGAIN"): job["again"] = True
PTS = json.load(open(f"{HERE}/{who}-points.json")) if os.path.exists(f"{HERE}/{who}-points.json") else {}
if PTS.get("charm", {}).get("brow"):
    pl = dict(np.load(job["places"])); up = np.array(PTS["charm"]["brow"], float)
    for v in ("front", "3q", "side"):
        if v + "_n" in pl: X = pl[v + "_X"].copy(); i = np.isin(pl[v + "_n"], [70, 63, 105, 66, 107, 46, 53, 52, 65, 55, 300, 293, 334, 296, 336, 276, 283, 282, 295, 285]); X[i, 1] += np.interp(np.abs(X[i, 0]) * 1000, up[:, 0], up[:, 1]) / 1000; pl[v + "_X"] = X
    job["places"] = job["places"].replace("-places", "-places-sheet"); np.savez_compressed(job["places"], **pl)
json.dump(job, open(f"{work}/{who}-skin-job.json", "w")); im, w, dbg = skin.make(job); a = (im[..., ::-1] * 255).clip(0, 255).round().astype(np.uint8); cv2.imwrite(f"{work}/{who}-sheet.png", a); [cv2.imwrite(f"{work}/{who}-sheet-{k}.jpg", (v[..., ::-1] * 255).astype(np.uint8)) for k, v in dbg.items() if not k.endswith("_")]
small = cv2.resize(a, (1024, 768), interpolation=cv2.INTER_AREA)
if wide != 2048: a = cv2.resize(a, (wide, wide * 3 // 4), interpolation=cv2.INTER_AREA)
cv2.imwrite(out, a, [cv2.IMWRITE_WEBP_QUALITY, qu]); cv2.imwrite(out.replace(".webp", "-s.webp"), small, [cv2.IMWRITE_WEBP_QUALITY, 72]); print(out, os.path.getsize(out) // 1024, "KB, for phones", os.path.getsize(out.replace(".webp", "-s.webp")) // 1024)
