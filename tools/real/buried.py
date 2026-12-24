"""Which texels of a light map lie inside or under something (the road under the kerb, a floor under a wall, a wall's foot in the
pavement). They get no light, and their black would creep out along every edge: light.py and room_bake.py fill them from beside.
For Blender (bake.py, room_bake.py):  M = buried(ob, img, w, h, L)   → True where empty."""
import bpy, numpy as np, mathutils, time

def buried(ob, img, w, h, L, dark=.12, reach=.5, thick=.8):
    t0 = time.time(); sc = bpy.context.scene; cy = sc.cycles; spp = cy.samples; cy.samples = 1; got = []
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for kind, more in (("POSITION", {}), ("NORMAL", {"normal_space": "OBJECT"})):
        img.pixels.foreach_set(np.zeros(w * h * 4, np.float32)); bpy.ops.object.bake(type=kind, use_clear=False, margin=0, **more); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); got.append(a.reshape(h, w, 4)[..., :3].copy())
    cy.samples = spp; P, N = got; on = np.abs(N).sum(-1) > 0; N = N * 2 - 1; lum = L.mean(-1); med = np.median(lum[(lum > 0) & on]); c = on & (lum < dark * med); ys, xs = np.nonzero(c); M = np.zeros((h, w), bool); dg = bpy.context.evaluated_depsgraph_get(); V = mathutils.Vector; cast = sc.ray_cast; up = V((0, 0, 1)); sides = [V((1, 0, 0)), V((-1, 0, 0)), V((0, 1, 0)), V((0, -1, 0))]
    def back(o, d, far): r = cast(dg, o, d, distance=far); return r[0] and r[2].dot(d) > .05
    for y, x in zip(ys.tolist(), xs.tolist()):
        o = V((P[y, x] + N[y, x] * .012).tolist())
        if back(o, up, reach) or all(back(o, d, thick) for d in sides): M[y, x] = True
    M |= ~on & (lum > 0) & (lum < dark * med)  # (the rim the light was carried on to beside them)
    print("buried", int(M.sum()), "of", len(ys), "dark texels,", int(on.sum()), "in all,", round(time.time() - t0, 1), "s", flush=True); return M

def near(ob, img, w, h, dist, spp):
    """How open each texel is to what stands close by (0 to 1): light times this sets tables, chairs, kerbs and pots down on their ground."""
    t0 = time.time(); sc = bpy.context.scene; cy = sc.cycles; was = cy.samples; cy.samples = spp; sc.world.light_settings.distance = dist
    bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob; img.pixels.foreach_set(np.zeros(w * h * 4, np.float32)); bpy.ops.object.bake(type="AO", use_clear=False, margin=3); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); cy.samples = was; A = np.clip(a.reshape(h, w, 4)[..., 0], 0, 1)
    print("near things:", np.percentile(A[A > 0], [5, 25, 50, 75]).round(2), round(time.time() - t0, 1), "s", flush=True); return A
