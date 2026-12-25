"""Works out a room's light with Blender's path tracer (pip install bpy oidn): the street's and the sky's light through its
windows, its lamps, and all that bounces, the sun's bounce included (the sun itself is drawn live).
  REAL_PORT=5202 node tools/real/room.mjs /tmp/rooms ROOM --shapes          (writes the room's shapes)
  tools/real/heavy.sh python3 tools/real/room_bake.py /tmp/rooms ROOM [size] [samples] [--field-only]
A first look: size 512, samples 24 (under a minute). The last word: the size the room's own file names, 160 samples.
Writes public/real/rooms/ROOM.webp, ROOM-s.webp (half, for phones) and ROOM-f.webp (the light for people, six ways)."""
import bpy, mathutils, numpy as np, json, os, sys, time, glob, ctypes
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.join(os.getcwd(), "tools/real")); from room_level import level, middle
A = [a for a in sys.argv[1:] if not a.startswith("--")]; D, ID = A[0], A[1]; I = json.load(open(f"{D}/{ID}.json")); S = int(A[2]) if len(A) > 2 else I["size"]; SPP = int(A[3]) if len(A) > 3 else 160; OUT = os.environ.get("OUT", "public/real/rooms"); W_, D_, H_ = I["w"], I["d"], I["h"]; SC = np.array([4.55, 3.95, 3.1]); SUN = np.array(I["sun"]); T0 = time.time()
f = lambda n: np.fromfile(f"{D}/{ID}.{n}.f32", np.float32); zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); B = lambda v: mathutils.Vector((v[0], -v[2], v[1]))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; cy = sc.cycles; cy.device = "CPU"; cy.samples = SPP; cy.max_bounces = 7; cy.diffuse_bounces = 7; cy.glossy_bounces = 0; cy.transmission_bounces = 0; cy.sample_clamp_indirect = 4; cy.use_adaptive_sampling = False; cy.use_denoising = False
# ---- what stands outside: the pictures taken from the windows (views.mjs), each for the way it looks
N = {"front": ((0, 1), (-1, 0)), "back": ((0, -1), (1, 0)), "left": ((-1, 0), (0, -1)), "right": ((1, 0), (0, 1))}; W, H = 1024, 512; vv, uu = np.meshgrid((np.arange(H) + .5) / H, (np.arange(W) + .5) / W, indexing="ij"); phi = -(uu - .5) * 2 * np.pi; el = (vv - .5) * np.pi; b = np.stack([np.cos(el) * np.cos(phi), np.cos(el) * np.sin(phi), np.sin(el)], -1); d = np.stack([b[..., 0], b[..., 2], -b[..., 1]], -1); px = np.zeros((H, W, 3)); best = np.full((H, W), -2.)
for s in I["far"]:
    p = f"public/real/rooms/{ID}-{s}.webp"
    if not os.path.exists(p): print("no view", s, "- run views.mjs"); continue
    im = np.asarray(Image.open(p).convert("RGB")).astype(np.float32) / 255; im = im ** 2 * 4; n, r = N[s]; dn = d[..., 0] * n[0] + d[..., 2] * n[1]; dr = d[..., 0] * r[0] + d[..., 2] * r[1]; az = np.arctan2(dr, np.maximum(dn, 1e-4)); e2 = np.arcsin(np.clip(d[..., 1], -1, 1)); u = np.clip((az / np.pi + .5) * im.shape[1], 0, im.shape[1] - 1).astype(int); v = np.clip((1 - (e2 + np.pi * .4) / (np.pi * 11 / 15)) * im.shape[0], 0, im.shape[0] - 1).astype(int); q = dn > best; px[q] = im[v, u][q]; best[q] = dn[q]
g = px.mean(-1, keepdims=True); k = np.clip(-d[..., 1:2] * 6, 0, 1) * .6; px = px * (1 - k) + g * k # (lawn and road throw their colour onto every ceiling: a photograph shows it white)
im = bpy.data.images.new("sky", W, H, float_buffer=True, is_data=True); im.pixels.foreach_set(np.concatenate([px, np.ones((H, W, 1))], -1).astype(np.float32).ravel()); w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im; nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = I.get("day", 2.5)
l = bpy.data.lights.new("sun", "SUN"); l.energy = SC.max(); l.color = SC / SC.max(); l.angle = .0105; lo = bpy.data.objects.new("sun", l); sc.collection.objects.link(lo); lo.rotation_euler = B(SUN).to_track_quat("Z", "Y").to_euler()
import warnings; warnings.filterwarnings("ignore")
for q in I["lamps"]: p = bpy.data.lights.new("lamp", "POINT"); p.energy = q["power"]; p.color = q.get("color", [1, .7, .42]); p.shadow_soft_size = q.get("r", .05); o = bpy.data.objects.new("lamp", p); o.location = B(q["p"]); sc.collection.objects.link(o)
for g in I["glass"]:
    # (a way in for the light, so the tracer looks there first)
    U, V, P = (np.array(g[k], float) for k in ("u", "v", "p")); n = N[g["side"]][0]; p = bpy.data.lights.new("way", "AREA"); p.shape = "RECTANGLE"; p.size = np.linalg.norm(U); p.size_y = np.linalg.norm(V); p.cycles.is_portal = True; o = bpy.data.objects.new("way", p); c = P + U / 2 + V / 2 + np.array([n[0], 0, n[1]]) * .06; o.location = B(c); z = B((n[0], 0, n[1])); x = B(U / np.linalg.norm(U)); y = z.cross(x); o.matrix_world = mathutils.Matrix.Translation(B(c)) @ mathutils.Matrix((x, y, z)).transposed().to_4x4(); sc.collection.objects.link(o)
def mesh(name, pos, col, uv, target):
    n = len(pos) // 9; v = zup(pos.reshape(-1, 3)); me = bpy.data.meshes.new(name); me.vertices.add(n * 3); me.vertices.foreach_set("co", v.ravel()); me.loops.add(n * 3); me.loops.foreach_set("vertex_index", np.arange(n * 3)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n) * 3); me.update(calc_edges=True); a = me.color_attributes.new("c", "FLOAT_COLOR", "CORNER"); a.data.foreach_set("color", np.concatenate([np.repeat(col.reshape(-1, 3), 3, 0), np.ones((n * 3, 1))], 1).astype(np.float32).ravel()); me.uv_layers.new(name="u").data.foreach_set("uv", uv)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new("ShaderNodeOutputMaterial"); df = t.nodes.new("ShaderNodeBsdfDiffuse"); c = t.nodes.new("ShaderNodeVertexColor"); c.layer_name = "c"; t.links.new(c.outputs[0], df.inputs[0]); t.links.new(df.outputs[0], o.inputs[0]); i = t.nodes.new("ShaderNodeTexImage"); i.image = target; t.nodes.active = i; me.materials.append(m); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
light = bpy.data.images.new("light", S, S, float_buffer=True, is_data=True); col = np.clip(f("col"), 0, .85); room = mesh("room", f("pos"), col, f("uv"), light); print("triangles", len(room.data.polygons), "sun", SUN.round(2), "lamps", len(I["lamps"]), flush=True)
def bake(ob, img, w, h, margin):
    out = np.zeros((h, w, 3), np.float32)
    for sun, passes in ((True, {"INDIRECT"}), (False, {"DIRECT"})):
        img.pixels.foreach_set(np.zeros(w * h * 4, np.float32)); lo.hide_render = not sun; bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob; t = time.time(); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=False, margin=margin, margin_type="EXTEND"); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); out += a.reshape(h, w, 4)[..., :3]; print("baked", ob.name, passes, round(time.time() - t), "s", flush=True)
    return out
def denoise(L):
    try:
        import oidn_lib  # noqa: F401
    except ImportError: pass
    try:
        for p in glob.glob("/usr/local/lib/python3*/*-packages/oidn/lib.linux.x64/libtbb.so.12*")[:1]: ctypes.CDLL(p, ctypes.RTLD_GLOBAL) # (libtbb.so.12.5 in some packages: loaded first, it is found under its short name)
        import oidn
        h, w = L.shape[:2]; dv = oidn.NewDevice(); oidn.CommitDevice(dv); fl = oidn.NewFilter(dv, "RTLightmap"); src = np.ascontiguousarray(L.astype(np.float32)); out = np.zeros_like(src); oidn.SetSharedFilterImage(fl, "color", src, oidn.FORMAT_FLOAT3, w, h); oidn.SetSharedFilterImage(fl, "output", out, oidn.FORMAT_FLOAT3, w, h); oidn.CommitFilter(fl); oidn.ExecuteFilter(fl); print("denoised", round(float(out.mean() / src.mean()), 3)); return np.maximum(out, 0)
    except Exception as x: print("no denoiser:", x); return L
calm = lambda L: (lambda g: g + (L - g) * .75)(L.mean(-1, keepdims=True)) # (what bounces off floors and wood tints a wall a quarter less than it would: the eye takes that away)
os.makedirs(OUT, exist_ok=True); SCALE = I["scale"]; pack = lambda L: Image.fromarray((np.clip(np.sqrt(np.clip(L / SCALE, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8))
if "--field-only" not in sys.argv:
    L = bake(room, light, S, S, 3); sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0]))); from buried import buried, close; hid = buried(room, light, S, S, L); raw = L.copy(); L[hid] = 0; L *= close(room, light, S, S, max(16, SPP // 3)); lit = (L.sum(-1) > 0).astype(np.float32)
    for s in (1., 2.5, 7.): g = gaussian_filter(lit, s); m = np.stack([gaussian_filter(L[..., c] * lit, s) for c in range(3)], -1) / np.maximum(g, 1e-4)[..., None]; q = (lit == 0) & (g > .02); L = np.where(q[..., None], m, L); lit = np.where(q, 1, lit)
    # (what gets no light at all is inside out, buried in something or forgotten: said here, so that somebody looks)
    med = np.median(L[lit > 0].mean(-1)); dark = {}
    for m, x, y, pw, ph, mx, my, mz, w_, h_ in I.get("pieces", []):
        if raw[y:y + ph, x:x + pw].mean() < .035 * med and w_ * h_ > 3e-4: dark.setdefault((m, round(w_, 1), round(h_, 1)), []).append((mx, my, mz))
    for k, v in sorted(dark.items(), key=lambda q: -q[0][1] * q[0][2] * len(q[1]))[:14]: print("NO LIGHT on", k[0], f"{k[1]} x {k[2]} m,", len(v), "times, first at", v[0], flush=True)
    L = denoise(L); m = L[lit > 0].mean(0); WB = np.clip((m.mean() / m) ** .8, .65, 1.8); L = calm(L * WB); mid = middle(L, lit > 0); L = level(L, mid); json.dump([WB.tolist(), mid], open(f"{D}/{ID}.wb.json", "w")); print("the light's own colour", (m / m.max()).round(2), "evened out by", WB.round(2), "middle", round(mid, 3)); print("light", np.percentile(L[lit > 0], [2, 25, 50, 75, 95, 99.5]).round(3)); im = pack(L); im.save(f"{OUT}/{ID}.webp", quality=88, method=6); im.resize((S // 2, S // 2), Image.BOX).save(f"{OUT}/{ID}-s.webp", quality=82, method=6)
# ---- the light for people, where a chest and a head are: 40 by 32 places, six ways
room.data.materials[0].node_tree.nodes.active.image = light; NX, NZ, Y = 40, 32, 1.35; DIRS = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]; cx, cz = W_ / NX, D_ / NZ; P, U = [], []
for i, n in enumerate(DIRS):
    n = np.array(n, float); a = np.array((0, 1., 0)) if abs(n[1]) < .5 else np.array((0, 0, 1.)); s = np.cross(a, n); s /= np.linalg.norm(s); a = np.cross(n, s); r = .09
    for z in range(NZ):
        for x in range(NX): c = np.array([-W_ / 2 + (x + .5) * cx, Y, -D_ / 2 + (z + .5) * cz]) + n * .02; q = [c - s * r - a * r, c + s * r - a * r, c + s * r + a * r, c - s * r + a * r]; u0, u1, v0, v1 = x / NX, (x + 1) / NX, (i * NZ + z) / (6 * NZ), (i * NZ + z + 1) / (6 * NZ); k = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; P += [q[j] for j in (0, 1, 2, 0, 2, 3)]; U += [k[j] for j in (0, 1, 2, 0, 2, 3)]
fld = bpy.data.images.new("field", NX, 6 * NZ, float_buffer=True, is_data=True); P = np.array(P); fo = mesh("field", P.astype(np.float32).ravel(), np.full((len(P) // 3, 3), .5), np.array(U, np.float32).ravel(), fld); [setattr(fo, k, False) for k in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter")]; cy.samples = max(256, SPP * 4); F = bake(fo, fld, NX, 6 * NZ, 0)
for i in range(6): F[i * NZ:(i + 1) * NZ] = gaussian_filter(F[i * NZ:(i + 1) * NZ], (.8, .8, 0), mode="nearest")
WB, mid = json.load(open(f"{D}/{ID}.wb.json")) if os.path.exists(f"{D}/{ID}.wb.json") else ([1, 1, 1], None); F = calm(F * np.array(WB)); F = level(F, mid) if mid else F; print("for people, six ways:", [F[i * NZ:(i + 1) * NZ].mean((0, 1)).round(3).tolist() for i in range(6)]); pack(F).save(f"{OUT}/{ID}-f.webp", quality=95, method=6); print("done in", round(time.time() - T0), "s", {k: os.path.getsize(f"{OUT}/{ID}{k}.webp") // 1024 for k in ("", "-s", "-f") if os.path.exists(f"{OUT}/{ID}{k}.webp")}, "kB")
