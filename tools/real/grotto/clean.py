"""A path-traced picture without its noise (Open Image Denoise), as a jpg: clean.py in.npy out.jpg [exposure]"""
import numpy as np, sys, oidn
from PIL import Image
L = np.ascontiguousarray(np.load(sys.argv[1]).astype(np.float32)); h, w = L.shape[:2]; d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, "RT"); o = np.zeros_like(L); oidn.SetSharedFilterImage(f, "color", L, oidn.FORMAT_FLOAT3, w, h); oidn.SetSharedFilterImage(f, "output", o, oidn.FORMAT_FLOAT3, w, h); oidn.SetFilter1bool(f, "hdr", True) if hasattr(oidn, "SetFilter1bool") else None; oidn.CommitFilter(f); oidn.ExecuteFilter(f)
if sys.argv[2].endswith(".npy"): np.save(sys.argv[2], o); sys.exit()
c = np.maximum(o, 0) * float(sys.argv[3] if len(sys.argv) > 3 else 2.5); c = c * (1 + c / 16) / (1 + c); Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(sys.argv[2], quality=90)
