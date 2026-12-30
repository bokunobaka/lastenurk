# Builds every model and writes out/rex.blend + out/rex.glb.   blender -b -P blender/build.py
import sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from kit import clear
from dinos import CAST
from friends import para, piu, raptor, spino, pachy, turtle
from props import all_props
from stories import all_story_props
from kinder import all_kinder
from goodnight import all_goodnight
from angry import all_angry

t = time.time()
out = os.path.join(HERE, "..", "out")
os.makedirs(out, exist_ok=True)
clear()
all_props()
all_story_props()
for f in (*CAST.values(), para, piu, raptor, spino, pachy, turtle):
    f()
all_kinder()
all_goodnight()
all_angry()
bpy.ops.export_scene.gltf(filepath=os.path.join(out, "rex.glb"), export_format="GLB", export_yup=True, export_animations=False,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_def_bones=False,
                          export_rest_position_armature=True)
# spread everything out so that the .blend is nice to open
x = 0
for i, o in enumerate(o for o in bpy.data.objects if o.parent is None):
    o.location = ((i % 9) * 4 - 16, (i // 9) * 5, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "rex.blend"))
print("done in", round(time.time() - t), "s")
