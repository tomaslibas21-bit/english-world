"""The grotto's light for Blender's path tracer: the sun through the openings in its roof, the sky's light with it, water
that glows from inside, what grows there and shines. Used by look.py (a quick picture) and bake.py."""
import bpy, mathutils, numpy as np, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cave as G
# (Open Image Denoise looks for its helper library under a name the package leaves out)
_t = f"{G.TMP}/tbb"; os.makedirs(_t, exist_ok=True); import importlib.util; _s = importlib.util.find_spec("oidn").submodule_search_locations[0] + "/lib.linux.x64/libtbb.so.12.5"; os.path.lexists(_t + "/libtbb.so.12") or os.symlink(_s, _t + "/libtbb.so.12"); OIDN = f"env LD_LIBRARY_PATH={_t}"
SUNC = np.array([7.0, 6.1, 4.7]); SKYC = np.array([2.1, 2.4, 2.7]); zup = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); z1 = lambda x, y, z: mathutils.Vector((x, -z, y))
ALB = {"rock": (.42, .38, .31), "calcite": (.62, .55, .43), "moss": (.10, .16, .05), "bark": (.24, .19, .14), "road": (.60, .55, .45), "silt": (.36, .32, .26), "stain": (.17, .15, .13)}
def albedo(m):
    c = np.tile(ALB["rock"], (len(m), 1)).astype(np.float64)
    for k, n in ((6, "stain"), (5, "silt"), (1, "calcite"), (4, "road"), (2, "moss"), (3, "bark")): w = (m[:, k] * (.7 if n == "stain" else 1))[:, None]; c = c * (1 - w) + np.array(ALB[n]) * w
    u = m[:, 7][:, None]; return c * (1 - u) + c * np.array([.35, 1.05, 1.0]) * u
def begin(spp):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "CPU"; c.samples = spp; c.max_bounces = 7; c.diffuse_bounces = 7; c.glossy_bounces = 0; c.sample_clamp_indirect = 8; c.use_adaptive_sampling = False; c.use_denoising = False; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1); return sc
def obj(name, V, F, col=None, emit=None, uv=None):
    me = bpy.data.meshes.new(name); n = len(F); me.vertices.add(len(V)); me.vertices.foreach_set("co", zup(np.asarray(V, np.float32)).ravel()); me.loops.add(n * 3); me.loops.foreach_set("vertex_index", np.asarray(F, np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n, dtype=np.int32) * 3); me.polygons.foreach_set("use_smooth", np.ones(n, bool)); me.update(calc_edges=True)
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new("ShaderNodeOutputMaterial"); df = t.nodes.new("ShaderNodeBsdfDiffuse"); add = t.nodes.new("ShaderNodeAddShader"); em = t.nodes.new("ShaderNodeEmission"); em.inputs[1].default_value = 1; em.inputs[0].default_value = (0, 0, 0, 1)
    for nm, a, to in (("c", col, df.inputs[0]), ("e", emit, em.inputs[0])):
        if a is None: continue
        a = np.asarray(a, np.float32); 
        if a.ndim == 1: to.default_value = (*a[:3], 1); continue
        at = me.color_attributes.new(nm, "FLOAT_COLOR", "POINT"); at.data.foreach_set("color", np.concatenate([a, np.ones((len(a), 1), np.float32)], 1).ravel()); vc = t.nodes.new("ShaderNodeVertexColor"); vc.layer_name = nm; t.links.new(vc.outputs[0], to)
    if emit is None: t.links.new(df.outputs[0], o.inputs[0])
    else: t.links.new(df.outputs[0], add.inputs[0]); t.links.new(em.outputs[0], add.inputs[1]); t.links.new(add.outputs[0], o.inputs[0])
    if uv is not None: me.uv_layers.new(name="u").data.foreach_set("uv", np.asarray(uv, np.float32)[np.asarray(F).ravel()].ravel())
    me.materials.append(m); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def rock(V, F, shade=False, name="rock"):
    d, m = G.field(V, True); c = albedo(m); depth = np.clip(-V[:, 1] - .05, 0, 2.6); g = (m[:, 7] * (.35 + .3 * depth))[:, None] * np.array([.008, .085, .125]) * .75 * np.where(V[:, 2] < -46, 1.5, 1.)[:, None]
    mouth = np.clip((V[:, 2] - 14) / 3, 0, 1)[:, None]; g = g + mouth * np.array([.12, .9, .95]) * 1.3  # (the cenote's own water beyond the cave's mouth)
    return obj(name, V, F, c, g)
def lights():
    sc = bpy.context.scene; l = bpy.data.lights.new("sun", "SUN"); l.energy = SUNC.max(); l.color = SUNC / SUNC.max(); l.angle = .012; o = bpy.data.objects.new("sun", l); sc.collection.objects.link(o); o.rotation_euler = mathutils.Vector((-G.SUN[0], G.SUN[1], 1)).to_track_quat("Z", "Y").to_euler()
    def disc(x, y, z, r, c, look=(0, -1, 0), ry=None):
        c = np.asarray(c, float); a = bpy.data.lights.new("sky", "AREA"); a.shape = "ELLIPSE" if ry else "DISK"; a.size = r * 2; 
        if ry: a.size_y = ry * 2
        a.energy = c.max() * math.pi * math.pi * r * (ry or r); a.color = c / c.max(); q = bpy.data.objects.new("sky", a); q.location = z1(x, y, z); q.rotation_euler = z1(*look).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(q)
    for x, z, r, y in G.EYES: h = G.TALL; disc(x - G.SUN[0] * h * .75, y + h, z - G.SUN[1] * h * .75, r * 1.25, SKYC * (1 if r > 1.7 else 3.5)) # (small openings: more of the sky than there is, or the halls stay black)
    a = G.TUN[1]; disc(a[2] - .8, 1.7, a[3] + .15, .45, SKYC * 2.2, (-1, 0, .25), 1.7); disc(0, .35, 18.2, 2.0, SKYC * 1.6, (0, 0, -1), .5)
    return o
