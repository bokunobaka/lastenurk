# Builds every model and writes out/frida.blend + out/frida.glb.   blender -b -P blender/build.py [-- names to build only those]
import sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault("STRICT", "1")
import bpy
import kit
import cast

t = time.time()
only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = os.path.join(HERE, "..", "out")
os.makedirs(out, exist_ok=True)
kit.clear()
if not os.path.exists(kit.LACE):
    kit.lace_picture()
for group in (cast.PROPS, cast.CROWNS, cast.CAST):
    for n, f in group.items():
        if not only or n in only:
            friend = n in ("mia", "lenna", "eliise", "kertu")
            for lod in ([1.0] if n not in ("frida", "mia", "lenna", "eliise", "kertu") else [0.55] if friend and not only else [1.0, 0.55]):
                kit.LOD = lod  # 0.55 = the light one, for pages with everybody. The friends are only ever seen all together
                try:
                    f()
                except Exception as e:
                    if os.environ["STRICT"]:
                        raise
                    print("FAILED", n, repr(e))
            kit.LOD = 1.0
bpy.ops.export_scene.gltf(filepath=os.path.join(out, "frida.glb"), export_format="GLB", export_yup=True, export_animations=False, export_image_format="NONE",
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=True, export_def_bones=False,
                          export_rest_position_armature=True)
for i, o in enumerate(o for o in bpy.data.objects if o.parent is None):  # spread out, so that the .blend is nice to open
    o.location = ((i % 12) * 2 - 11, (i // 12) * 3, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "frida.blend"))
print("done in", round(time.time() - t), "s")
