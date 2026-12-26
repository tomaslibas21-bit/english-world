"""Works out the town's light with Blender's path tracer (pip install bpy): the sky's light and everything that bounces
(the sun itself is drawn live). One picture for each part of town:
  python3 bake.py SHAPES_DIR clouds.f32 OUT.npy ZONE [size] [samples]
and the light over the ground, for whoever walks there:   python3 bake.py SHAPES_DIR clouds.f32 OUT.webp field 0 256
Same sky and sun as src/game/real/light.ts.
Another place than the town (west of it, say): ZONES=cenote,ruins in front of the command, and for its light over the
ground FIELD=x0,x1,z0,z1 (with SHAPES_DIR/field.y.f32, the height to look from in every half metre, if it is not level)."""
import bpy, numpy as np, sys, time, os
D, CL, OUT, Z = sys.argv[1:5]; S = int(sys.argv[5]) if len(sys.argv) > 5 else 2048; SPP = int(sys.argv[6]) if len(sys.argv) > 6 else 64; ZONES = os.environ.get("ZONES", "east,centre,west,south,beach").split(","); FIELD = Z == "field"; S = S or 8
f = lambda n: np.fromfile(f"{D}/{n}.f32", np.float32)
SUN = np.array([-0.66, 0.56, 0.5]); SUN /= np.linalg.norm(SUN); SC = np.array([4.55, 3.95, 3.1])
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t
def sky(d, clouds):
    h = np.maximum(d[..., 1], 0)[..., None]; mu = (d @ SUN)[..., None]
    c = mix(np.array([.2, .38, .66]), np.array([.075, .185, .44]), ss(.16, .85, h)); c = mix(np.array([.6, .7, .77]), c, 1 - np.exp(-h * 7.5)); c = c * (.82 + .3 * mu * mu); g = np.maximum(mu, 0); c = c + np.array([1, .8, .56]) * (g ** 7 * .3 + g ** 60 * .5)
    H, W = clouds.shape[:2]; el = np.arcsin(np.clip(d[..., 1], 0, 1)) / 1.2217305; u = (np.arctan2(d[..., 2], d[..., 0]) / (2 * np.pi)) % 1; j = np.clip(el ** .625 * H, 0, H - 1).astype(int); k = clouds[j, (u * W).astype(int) % W]
    a = np.where(el < 1, k[..., 0], 0)[..., None]; l = np.minimum(k[..., 1], 1.7)[..., None]; amb = mix(np.array([.36, .43, .53]), np.array([.62, .66, .7]), ss(.35, 0, h))
    c = mix(c, l * np.array([1.18, 1.06, .9]) + amb * .82 + np.array([.3, .22, .12]) * g ** 6, a)
    return np.where(d[..., 1:2] < 0, np.array([.16, .165, .15]), c)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; cy = sc.cycles; cy.device = "CPU"; cy.samples = SPP; cy.max_bounces = 5; cy.diffuse_bounces = 5; cy.glossy_bounces = 0; cy.transmission_bounces = 0; cy.sample_clamp_indirect = 6; cy.use_adaptive_sampling = False; cy.use_denoising = False
W, H = 1024, 512; clouds = np.fromfile(CL, np.float32); clouds = clouds.reshape(int((clouds.size / 8) ** .5), -1, 2)
vv, uu = np.meshgrid((np.arange(H) + .5) / H, (np.arange(W) + .5) / W, indexing="ij"); phi = -(uu - .5) * 2 * np.pi; el = (vv - .5) * np.pi
b = np.stack([np.cos(el) * np.cos(phi), np.cos(el) * np.sin(phi), np.sin(el)], -1); d = np.stack([b[..., 0], b[..., 2], -b[..., 1]], -1); px = sky(d, clouds); print("sky on the ground, over pi:", (px * np.maximum(np.sin(el), 0)[..., None] * np.cos(el)[..., None]).sum((0, 1)) * (2 * np.pi / W) * (np.pi / H) / np.pi)
im = bpy.data.images.new("sky", W, H, float_buffer=True, is_data=True); im.pixels.foreach_set(np.concatenate([px, np.ones((H, W, 1))], -1).astype(np.float32).ravel())
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im; nt.links.new(e.outputs[0], bg.inputs[0])
l = bpy.data.lights.new("sun", "SUN"); l.energy = SC.max(); l.color = SC / SC.max(); l.angle = .0105; lo = bpy.data.objects.new("sun", l); sc.collection.objects.link(lo); import mathutils; lo.rotation_euler = mathutils.Vector((SUN[0], -SUN[2], SUN[1])).to_track_quat("Z", "Y").to_euler()
zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
target = bpy.data.images.new("light", S, S, float_buffer=True, is_data=True)
def mesh(name, pos, col, uv=None):
    n = len(pos) // 9; v = zup(pos.reshape(-1, 3)); me = bpy.data.meshes.new(name); me.vertices.add(n * 3); me.vertices.foreach_set("co", v.ravel()); me.loops.add(n * 3); me.loops.foreach_set("vertex_index", np.arange(n * 3)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n) * 3); me.update(calc_edges=True)
    a = me.color_attributes.new("c", "FLOAT_COLOR", "CORNER"); a.data.foreach_set("color", np.concatenate([np.repeat(col.reshape(-1, 3), 3, 0), np.ones((n * 3, 1))], 1).astype(np.float32).ravel())
    if uv is not None: me.uv_layers.new(name="u").data.foreach_set("uv", uv)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new("ShaderNodeOutputMaterial"); df = t.nodes.new("ShaderNodeBsdfDiffuse"); c = t.nodes.new("ShaderNodeVertexColor"); c.layer_name = "c"; t.links.new(c.outputs[0], df.inputs[0]); t.links.new(df.outputs[0], o.inputs[0])
    if col.max() > 5: # lamps (export-bake.mjs marks them: 10 and more) shine
        em = t.nodes.new("ShaderNodeEmission"); mx = t.nodes.new("ShaderNodeMixShader"); sp = t.nodes.new("ShaderNodeSeparateColor"); gt = t.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 5; t.links.new(c.outputs[0], em.inputs[0]); t.links.new(c.outputs[0], sp.inputs[0]); t.links.new(sp.outputs[0], gt.inputs[0]); t.links.new(gt.outputs[0], mx.inputs[0]); t.links.new(df.outputs[0], mx.inputs[1]); t.links.new(em.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs[0])
    if uv is not None: i = t.nodes.new("ShaderNodeTexImage"); i.image = target; t.nodes.active = i
    me.materials.append(m); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
others = [z for z in ZONES if z != Z]; near_o = None
if not FIELD: near_o = mesh("near", f(f"{Z}.pos"), f(f"{Z}.col").reshape(-1, 3), f(f"{Z}.uv"))
for z in others: mesh("shade-" + z, f(f"{z}.pos"), f(f"{z}.col").reshape(-1, 3))
mesh("loose", f("loose.pos"), f("loose.col").reshape(-1, 3)); print("triangles", sum(len(o.data.polygons) for o in sc.collection.objects if o.type == "MESH"), flush=True)
bk = sc.render.bake; bk.margin = 3; bk.margin_type = "EXTEND"; bk.use_clear = False
if FIELD:
    X0, X1, Z0, Z1 = [float(v) for v in os.environ.get("FIELD", "-114,138,-88,88").split(",")]; C = .5; HY = np.fromfile(f"{D}/field.y.f32", np.float32).reshape(-1, int((X1 - X0) / C)) if os.path.exists(f"{D}/field.y.f32") else None; NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C); fld = bpy.data.images.new("field", NX, NZ * 2, float_buffer=True, is_data=True); quads = []
    for part, up in enumerate((True, False)):
        # (a metre over the ground; over the kiosk's floor for the square it stands on)
        kx0, kx1, kz0, kz1 = 25.5, 34.5, -34.5, -25.5; A, U = [], []
        for x0, x1, z0, z1, y in ((X0 + i * C, X0 + i * C + C, Z0 + j * C, Z0 + j * C + C, HY[j, i]) for j in range(NZ) for i in range(NX)) if HY is not None else ((X0, X1, Z0, kz0, 1.1), (X0, X1, kz1, Z1, 1.1), (X0, kx0, kz0, kz1, 1.1), (kx1, X1, kz0, kz1, 1.1), (kx0, kx1, kz0, kz1, 2.25)):
            c = [(x0, z1), (x1, z1), (x1, z0), (x0, z1), (x1, z0), (x0, z0)]; c = c if up else [c[i] for i in (0, 2, 1, 3, 5, 4)]
            A += [(x, y, z) for x, z in c]; U += [((x - X0) / (X1 - X0), ((z - Z0) / (Z1 - Z0) + part) * .5) for x, z in c]
        a = np.array(A, float); uv_ = np.array(U, float); target = fld; q = mesh(f"field{part}", a.ravel(), np.ones((len(a) // 3, 3)) * .5, uv_.astype(np.float32).ravel())
        for k in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter"): setattr(q, k, False)
        quads.append(q)
    bk.margin = 0; res = 0
    for sun, passes in ((True, {"INDIRECT"}), (False, {"DIRECT"})):
        fld.pixels.foreach_set(np.zeros(NX * NZ * 8, np.float32)); lo.hide_render = not sun; bg.inputs[1].default_value = 1
        for q in quads: bpy.ops.object.select_all(action="DESELECT"); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=False, margin=0)
        a = np.empty(NX * NZ * 8, np.float32); fld.pixels.foreach_get(a); res = res + a.reshape(NZ * 2, NX, 4)[..., :3]
    from PIL import Image; from scipy.ndimage import gaussian_filter
    # (only light from open ground counts: field.open.f32, made by walkmap.ts --open, says where; or whoever stands by a wall gets the dark inside of the house)
    ok = np.fromfile(f"{D}/field.open.f32", np.float32).reshape(NZ, NX)[..., None] if os.path.exists(f"{D}/field.open.f32") else None
    for h in (slice(0, NZ), slice(NZ, 2 * NZ)):
        if ok is None: res[h] = gaussian_filter(res[h], (1.1, 1.1, 0), mode="nearest"); continue
        r = res[h] * 0; got = np.zeros((NZ, NX, 1))
        for q in (1.1, 2.5, 7.0): w = gaussian_filter(ok, (q, q, 0), mode="nearest"); r = np.where((got == 0) & (w > .04), gaussian_filter(res[h] * ok, (q, q, 0), mode="nearest") / np.maximum(w, 1e-4), r); got = np.maximum(got, w > .04)
        res[h] = r
    # (SIDES=file.webp: and what comes from +x, -x, +z, -z, at half the size, one tile over the other: field-side.webp. People have a light side and a dark one by it: six.ts)
    if os.environ.get("SIDES"):
        for q in quads: q.hide_render = True
        MX, MZ, W2 = NX // 2, NZ // 2, 2 * C; i, j = np.meshgrid(np.arange(MX), np.arange(MZ)); x, z = X0 + (i + .5) * W2, Z0 + (j + .5) * W2; y = np.where((abs(x - 30) < 4.5) & (abs(z + 30) < 4.5), 2.5, 1.35) if HY is None else HY[np.minimum(j * 2 + 1, NZ - 1), np.minimum(i * 2 + 1, NX - 1)] + .25; P, U = [], []
        for t, n in enumerate(((1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1))):
            n = np.array(n, float); a = np.array((0, 1., 0)); s_ = np.cross(a, n); c = np.stack([x, y, z], -1) + n * .02; r = .1; k = [c + s_ * p_ * r + a * q_ * r for p_, q_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; u = [np.stack([(i + e) / MX, (t * MZ + j + f_) / (4 * MZ)], -1) for e, f_ in ((0, 0), (1, 0), (1, 1), (0, 1))]
            P.append(np.stack([k[e] for e in (0, 1, 2, 0, 2, 3)], 2).reshape(-1, 3)); U.append(np.stack([u[e] for e in (0, 1, 2, 0, 2, 3)], 2).reshape(-1, 2))
        P, U = np.concatenate(P).astype(np.float32), np.concatenate(U).astype(np.float32); sd = target = bpy.data.images.new("sides", MX, MZ * 4, float_buffer=True, is_data=True); q = mesh("sides", P.ravel(), np.ones((len(P) // 3, 3)) * .5, U.ravel()); [setattr(q, k, False) for k in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter")]; tot = 0
        for sun, passes in ((True, {"INDIRECT"}), (False, {"DIRECT"})):
            sd.pixels.foreach_set(np.zeros(MX * MZ * 16, np.float32)); lo.hide_render = not sun; bg.inputs[1].default_value = 1; bpy.ops.object.select_all(action="DESELECT"); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=False, margin=0); a = np.empty(MX * MZ * 16, np.float32); sd.pixels.foreach_get(a); tot = tot + a.reshape(MZ * 4, MX, 4)[..., :3]
        o2 = (ok[::2, ::2] + ok[1::2, ::2] + ok[::2, 1::2] + ok[1::2, 1::2]) / 4 if ok is not None else np.ones((MZ, MX, 1), np.float32)
        for t in range(4):
            h = slice(t * MZ, (t + 1) * MZ); r = tot[h] * 0; got = np.zeros((MZ, MX, 1))
            for g in (.7, 1.6, 4.0): w_ = gaussian_filter(o2, (g, g, 0), mode="nearest"); r = np.where((got == 0) & (w_ > .04), gaussian_filter(tot[h] * o2, (g, g, 0), mode="nearest") / np.maximum(w_, 1e-4), r); got = np.maximum(got, w_ > .04)
            tot[h] = r
        print("sides", MX, MZ, [tot[t * MZ:(t + 1) * MZ].mean((0, 1)).round(3).tolist() for t in range(4)]); sys.path.insert(0, 'tools/real'); from shade import shade; Image.fromarray((np.clip(np.sqrt(np.clip(shade(tot) / 2.4, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)).save(os.environ["SIDES"], quality=92, method=6)
    print("field", NX, NZ, "up", res[:NZ].mean((0, 1)).round(3), res[:NZ].min().round(3), res[:NZ].max().round(3), "down", res[NZ:].mean((0, 1)).round(3)); sys.path.insert(0, 'tools/real'); from shade import shade; res = shade(res); im = Image.fromarray((np.clip(np.sqrt(np.clip(res / 2.4, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)); im.save(OUT, quality=95, method=6); sys.exit()
def bake(objs, sun, world, passes):
    target.pixels.foreach_set(np.zeros(S * S * 4, np.float32)); lo.hide_render = not sun; bg.inputs[1].default_value = 1 if world else 0
    for o in objs:
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; t = time.time(); bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, use_clear=False, margin=3); print("baked", o.name, passes, round(time.time() - t), "s", flush=True)
    a = np.empty(S * S * 4, np.float32); target.pixels.foreach_get(a); return a.reshape(S, S, 4)[..., :3]
out = bake([near_o], True, True, {"INDIRECT"}); out = out + bake([near_o], False, True, {"DIRECT"})
sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0]))); from buried import buried, close; out[buried(near_o, target, S, S, out)] = 0  # (light.py fills these from beside)
out = out * close(near_o, target, S, S, max(16, SPP // 4), 1.0, .7, 2.0, 1.1)  # (a little more shade where things stand on their ground)
np.save(OUT, out.astype(np.float32)); print("range", np.percentile(out, [1, 25, 50, 75, 95, 99.5]))
