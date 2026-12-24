"""A quick picture of a cell's rock with Blender's path tracer, before anything is baked:
GROTTO=dir python3 look.py CELL.npz out.jpg x,y,z tx,ty,tz fov [w h spp] (several cameras: more x,y,z tx,ty,tz fov out)"""
import bpy, numpy as np, sys, os, mathutils
import light
def main():
    a = sys.argv; d = np.load(a[1]); W, H, SPP = 640, 360, 24; light.begin(SPP); light.rock(d["V"], d["F"], shade=True); light.lights()
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = "Standard"; sc.cycles.use_denoising = False; r = a[2:]
    cam = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", cam); sc.collection.objects.link(o); sc.camera = o; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
    for i in range(0, len(r), 4):
        out, p, t, fov = r[i], [float(v) for v in r[i + 1].split(",")], [float(v) for v in r[i + 2].split(",")], float(r[i + 3]); z = lambda q: mathutils.Vector((q[0], -q[2], q[1])); o.location = z(p); o.rotation_euler = (z(t) - z(p)).to_track_quat("-Z", "Y").to_euler(); cam.sensor_fit = "VERTICAL"; cam.angle = np.radians(fov); cam.clip_start = .05
        sc.render.filepath = "/tmp/grotto/look.exr"; bpy.ops.render.render(write_still=True); im = bpy.data.images.load("/tmp/grotto/look.exr", check_existing=False); px = np.array(im.pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3].copy(); np.save("/tmp/grotto/look.npy", px)
        os.system(f"{light.OIDN} python3 {os.path.dirname(os.path.abspath(__file__))}/clean.py /tmp/grotto/look.npy {out}"); bpy.data.images.remove(im)
main()
