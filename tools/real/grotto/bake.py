"""Works out the grotto's light with Blender's path tracer:
  python3 bake.py light CELL [size 2048] [samples 40]   the light on one cell's skin -> dir/light-CELL.npy (clean it with pack.py)
  python3 bake.py room CELL [samples 256]               the light in the air of one cell, from six sides -> dir/room-CELL.npy
  python3 bake.py field [samples 256]                   the light over the whole floor, for people -> dir/field.npy
The sun itself is not in it (the game draws it live), only what it sends back into the halls."""
import bpy, numpy as np, sys, os, time, json, math
import light as L
import cave as G
what = sys.argv[1]; I = int(sys.argv[2]) if what != "field" else -1; T = time.time()
load = lambda n: (lambda f: np.load(f) if os.path.exists(f) else None)(f"{G.TMP}/{n}.npz")
def glows(cells):
    """What grows there and shines (dress.py says where): small bodies of light."""
    for i in cells:
        fn = f"{G.TMP}/dress-{i}.json"
        if not os.path.exists(fn): continue
        V, F, E = [], [], []; oct_ = np.array([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)], float); of = np.array([(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)])
        for g in json.load(open(fn))["glow"]: x, y, z, r, h, c, e = g; F.append(of + len(V) * 6); V.append(oct_ * np.array([r, h, r]) + (x, y, z)); E.append(np.tile(np.array(c) * e, (6, 1)))
        if V: L.obj(f"glow{i}", np.concatenate(V), np.concatenate(F), (.3, .3, .3), np.concatenate(E))
def baker(spp):
    sc = L.begin(spp); sun = L.lights(); return sc, sun
def image(w, h): im = bpy.data.images.new("t", w, h, float_buffer=True, is_data=True); im.pixels.foreach_set(np.zeros(w * h * 4, np.float32)); return im
def target(o, im): m = o.data.materials[0].node_tree; n = m.nodes.new("ShaderNodeTexImage"); n.image = im; m.nodes.active = n
def go(sc, sun, act, sel, im, **k):
    out = 0
    for on, passes in ((True, {"INDIRECT"}), (False, {"DIRECT"})):
        sun.hide_render = not on; im.pixels.foreach_set(np.zeros(im.size[0] * im.size[1] * 4, np.float32)); bpy.ops.object.select_all(action="DESELECT")
        for o in sel: o.select_set(True)
        act.select_set(True); bpy.context.view_layer.objects.active = act; bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=False, **k); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); out = out + a.reshape(im.size[1], im.size[0], 4)[..., :3]; print("baked", passes, round(time.time() - T), "s", flush=True)
    return out
def rocks(sc, skip=()):
    for j in range(5):
        if j in skip or (I >= 0 and abs(j - I) > 1): continue
        d = load(f"cell-{j}"); d is not None and L.rock(d["V"], d["F"], name=f"rock{j}")
if what == "light":
    S = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; sc, sun = baker(int(sys.argv[4]) if len(sys.argv) > 4 else 40); X = sys.argv[5] if len(sys.argv) > 5 else ""; d = load(f"cell-{I}{X}"); h = load(f"fine-{I}"); hi = L.rock(h["V"], h["F"], name="fine"); del h; rocks(sc, (I,)); glows(range(max(0, I - 1), min(5, I + 2)))
    lo = L.obj("low", d["V"], d["F"], (.5, .5, .5), uv=d["UV"]); im = image(S, S); target(lo, im); out = go(sc, sun, lo, [hi], im, use_selected_to_active=True, cage_extrusion=.10, max_ray_distance=.35, margin=0); np.save(f"{G.TMP}/light-{I}{X}.npy", out.astype(np.float32))
else:
    # small looking plates in the air, seen by nobody: six at each place, one a texel
    if what == "room":
        spp = int(sys.argv[3]) if len(sys.argv) > 3 else 256; r = json.load(open(f"{G.TMP}/room-{I}.json")); nx, ny, nz = r["n"]; o, s = np.array(r["o"]), np.array(r["s"]); g = np.stack(np.meshgrid(range(nx), range(ny), range(nz), indexing="ij"), -1).transpose(2, 1, 0, 3).reshape(-1, 3); C = o + (g + .5) * s; W, H = nx * nz, ny * 6; cols, rows = g[:, 0] + g[:, 2] * nx, g[:, 1]
    else:
        spp = int(sys.argv[2]) if len(sys.argv) > 2 else 256; B = G.P["bounds"]; X0, Z0 = B["minX"], B["minZ"]; s = .5; nx, nz = int((B["maxX"] - X0) / s), int((B["maxZ"] - Z0) / s); g = np.stack(np.meshgrid(range(nx), range(nz), indexing="ij"), -1).transpose(1, 0, 2).reshape(-1, 2); C = np.stack([X0 + (g[:, 0] + .5) * s, np.full(len(g), 1.05), Z0 + (g[:, 1] + .5) * s], -1); W, H = nx, nz * 6; cols, rows = g[:, 0], g[:, 1]; ny = nz
    sc, sun = baker(spp); rocks(sc); glows(range(5) if I < 0 else range(max(0, I - 1), min(5, I + 2))); d = G.field(C) if False else None; G.place(G.furnish()); air = G.field(C) > .03; print("places", len(C), "in the air", air.sum(), flush=True)
    dirs = [((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)), ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0))]; V, F, UV = [], [], []; c = C[air]; e = .02; nv = 0
    for k, (n, u, w) in enumerate(dirs):
        n, u, w = map(np.array, (n, u, w)); q = np.stack([c + n * .02 + (-u - w) * e, c + n * .02 + (u - w) * e, c + n * .02 + (u + w) * e, c + n * .02 + (-u + w) * e], 1).reshape(-1, 3); V.append(q); b = np.arange(len(c))[:, None] * 4 + nv; F.append(np.concatenate([b + [0, 1, 2], b + [0, 2, 3]])); nv += len(q); a = np.stack([cols[air], rows[air] + k * ny], -1)[:, None] + np.array([(0, 0), (1, 0), (1, 1), (0, 1)]); UV.append((a / [W, H]).reshape(-1, 2))
    p = L.obj("plates", np.concatenate(V), np.concatenate(F), (.5, .5, .5), uv=np.concatenate(UV)); p.data.polygons.foreach_set("use_smooth", np.zeros(len(p.data.polygons), bool))
    for k in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter"): setattr(p, k, False)
    im = image(W, H); target(p, im); out = go(sc, sun, p, [], im, margin=0); np.save(f"{G.TMP}/{'room-%d' % I if I >= 0 else 'field'}.npy", out.astype(np.float32)); np.save(f"{G.TMP}/{'room-%d' % I if I >= 0 else 'field'}-air.npy", air)
