# The things of the Dino day game -> out/world.glb + out/world_budget.json.   blender -b -P blender/build_game_world.py [-- group group...]
# (then pack_world.mjs makes games/dino-day/src/assets/world.glb; "npm run game:world" does both)
import sys, os, time, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from kit import clear
import props
from gameprops import all_gameprops, BUDGET

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else None
t = time.time()
out = os.path.join(HERE, "..", "out")
os.makedirs(out, exist_ok=True)
clear()
if not only:  # straight from the books: things that are good as they are (the number = most triangles)
    P = props
    for f, tris in ((P.leaf, 260), (P.stone, 420), (P.slice_, 520), (P.strawberry, 420), (P.carrot, 360), (P.broccoli, 620), (P.star, 200), (P.cup, 420), (P.spoon, 160), (P.book_open, 520), (P.soup, 620)):
        BUDGET[f().name] = tris
    for f, tris in ((lambda: P._apple("apple", False), 420), (lambda: P.berry("berryRed", "#f0364f", "#58b84f"), 380), (lambda: P.berry("berryBlue", "#4f62d8", "#34408f"), 380), (lambda: P.egg_half("eggLow", False), 420), (lambda: P.egg_half("eggTop", True), 420),
                    (lambda: P.hat("hatRed", "#ff5c7a", "#ffe14d"), 420), (lambda: P.hat("hatBlue", "#3fa9e8", "#ffffff"), 420), (lambda: P.hat("hatPurple", "#a66cff", "#ffc4de"), 420)):
        BUDGET[f().name] = tris
all_gameprops(only)
name = "world_part" if only else "world"
bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + ".glb"), export_format="GLB", export_yup=True, export_animations=False,
                          export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False)
json.dump(BUDGET, open(os.path.join(out, name + "_budget.json"), "w"), indent=1)
print("done in", round(time.time() - t), "s")
