"""Quick pictures of a car with Blender (Cycles, few samples): python3 cars.py show NAME OUT.jpg [clay|zebra|paint] VIEW ...
A view: side, front, rear, top, q (front three quarters), r (rear three quarters), low, or x:y:z:tx:ty:tz:lens."""
import bpy, math, os
from mathutils import Vector
from PIL import Image
VIEWS = {"side": ((9.5, 1.0, 0), (0, .68, 0), 72), "front": ((0, .95, 9), (0, .68, 0), 100), "rear": ((0, .95, -9), (0, .68, 0), 100), "top": ((0.01, 11, 0), (0, .6, 0), 80), "q": ((3.6, 1.55, 5.0), (0, .62, .1), 50), "r": ((3.7, 1.75, -4.9), (0, .62, -.1), 50), "low": ((4.6, .75, 3.4), (0, .62, .1), 50)}
B = lambda p: (p[0], -p[2], p[1])
def material(name, c, rough=.4, metal=0., coat=0., alpha=1., zebra=False, back=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]
    if zebra:
        o = t.nodes["Material Output"]; co = t.nodes.new("ShaderNodeTexCoord"); s = t.nodes.new("ShaderNodeSeparateXYZ"); w = t.nodes.new("ShaderNodeMath"); w.operation = "MULTIPLY"; w.inputs[1].default_value = 34; q = t.nodes.new("ShaderNodeMath"); q.operation = "SINE"; g = t.nodes.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = 0; e = t.nodes.new("ShaderNodeEmission")
        for x, y in ((co.outputs["Reflection"], s.inputs[0]), (s.outputs["Z"], w.inputs[0]), (w.outputs[0], q.inputs[0]), (q.outputs[0], g.inputs[0]), (g.outputs[0], e.inputs["Strength"]), (e.outputs[0], o.inputs["Surface"])): t.links.new(x, y)
        return m
    if back: # (what one sees from behind shows bright green: a sheet the wrong way round, or a hole)
        o = t.nodes["Material Output"]; g = t.nodes.new("ShaderNodeNewGeometry"); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (0, 1, .1, 1); x = t.nodes.new("ShaderNodeMixShader"); t.links.new(g.outputs["Backfacing"], x.inputs[0]); t.links.new(b.outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs["Surface"])
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .03; b.inputs["Alpha"].default_value = alpha; return m
def show(meshes, out, mode="clay", views=("side", "q"), size=(800, 400), samples=12, colours=None, light=1.):
    """meshes: (kind, V, N, T); a row of pictures, one under the other"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = samples if mode != "zebra" else 6; sc.cycles.use_denoising = mode != "zebra"; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = "AgX" if mode != "zebra" else "Standard"; sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 12
    W = bpy.data.worlds.new("w"); sc.world = W; W.use_nodes = True; t = W.node_tree; bg = t.nodes["Background"]; co = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); r = t.nodes.new("ShaderNodeValToRGB"); t.links.new(co.outputs["Generated"], sp.inputs[0]); t.links.new(sp.outputs["Z"], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.16, .14, .12, 1); e[1].position = .5; e[1].color = (.12, .24, .5, 1)
    for p, c in ((.02, (.25, .23, .2, 1)), (.06, (.95, .95, .95, 1)), (.2, (.45, .6, .85, 1))): q = e.new(p); q.color = c
    bg.inputs[1].default_value = .9 * light; L = bpy.data.lights.new("s", "SUN"); L.energy = 3.2 * light; L.angle = .02; L.color = (1, .87, .7); o = bpy.data.objects.new("s", L); o.rotation_euler = (math.radians(50), 0, math.radians(55)); sc.collection.objects.link(o)
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; g.data.materials.append(material("ground", (.30, .28, .25), .9)); C = colours or {}; made = {}
    for kind, V, N, T in meshes:
        if not len(T) or (mode != "paint" and kind.startswith(("glass", "lens", "cover"))): continue
        if kind not in made: made[kind] = material(kind, *C.get(kind, ((.5, .5, .5), .5))) if mode == "paint" else material(kind, (.55, .55, .55), .45, back=True) if mode == "clay" else material(kind, (0, 0, 0), zebra=True)
        me = bpy.data.meshes.new(kind); me.from_pydata([B(v) for v in V], [], T.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(made[kind]); me.normals_split_custom_set_from_vertices([B(n) for n in N]); sc.collection.objects.link(bpy.data.objects.new(kind, me))
    cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co; pics = []
    for i, v in enumerate(views):
        if v in VIEWS: p, a, f = VIEWS[v]
        else: n = [float(x) for x in v.split(":")]; p, a, f = n[:3], n[3:6], n[6]
        cam.lens = f; cam.clip_start = .01; co.location = B(p); co.rotation_euler = (Vector(B(a)) - Vector(B(p))).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = f"/tmp/car-{os.getpid()}-{i}.png"; bpy.ops.render.render(write_still=True); pics.append(Image.open(sc.render.filepath).convert("RGB")); os.unlink(sc.render.filepath)
    w = Image.new("RGB", (size[0], size[1] * len(pics))); [w.paste(p, (0, i * size[1])) for i, p in enumerate(pics)]; w.save(out, quality=90)
