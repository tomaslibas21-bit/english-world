# Runs one of the light programs here inside Blender with the computer's graphics chip (a Mac's; "METAL" below for others: "OPTIX", "HIP"):
#   PYLIB=folder-with-pillow-scipy-oidn blender -b --factory-startup --python tools/real/blender_gpu.py -- tools/real/room_bake.py DIR ROOM 1024 512
import sys, os
sys.path.insert(0, os.environ.get("PYLIB", "")); import bpy
a = sys.argv[sys.argv.index("--") + 1:]; sys.argv = a
def GPU():
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    print("on", [d.name for d in p.devices if d.use], flush=True)
src = open(a[0]).read().replace('cy.device = "CPU"', 'cy.device = "GPU"; GPU()'); exec(compile(src, a[0], "exec"), {"__name__": "__main__", "GPU": GPU, "__file__": a[0]})
