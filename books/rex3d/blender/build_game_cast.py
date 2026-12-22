# The dinosaurs of the Dino day game: the six from the books, the mouse and seven friends, with `_ZONE` for recolouring.
#   blender -b -P blender/build_game_cast.py [-- names]   -> out/cast.glb + games/dino-day/src/assets/cast.json
import sys, os, time, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
import kit, dinos
try:
    import friends
except ImportError:
    friends = None

# main, dark (= accent), belly; then the related tints and what they follow; hat = where a hat sits, seen from the head bone
CAST = {
    "rex": ("#6fcb5c", "#3f9a3f", "#fff0b0", {"paint:#3f9a3f": "main", "tube:#3f9a3f": "main", "ball:#3f9a3f": "main", "#55b148": "dark", "#f0c978": "belly"}, [0.17, 0.73, 0.1, -0.3, 1]),
    "tipi": ("#6fbdf0", "#ff9fc8", "#dcf1ff", {"#3f8fc9": "main", "#4ba3df": "main", "#ffc4de": "dark", "#ff7fb4": "dark"}, [0, 0.4, 0.2, 0, 0.85]),
    "stella": ("#b295f0", "#ff86b8", "#efe6ff", {"#7d5cc4": "main", "#9b7ae0": "main", "#ffb0d0": "dark"}, [0.1, 0.42, 0.14, -0.25, 0.9]),
    "anki": ("#ffae55", "#dd8a35", "#ffe6c4", {"#d9822b": "main", "#b8641c": "dark", "#ffd9a0": "dark"}, [0, 0.4, 0.2, 0, 0.9]),
    "pteri": ("#ff93c1", "#ff5f9c", "#ffe6f1", {"#d9608f": "main", "#ffbfdb": "main"}, [0.05, 0.45, 0.04, -0.15, 0.7]),
    "bruuno": ("#ffce5c", "#efa232", "#fff3cc", {"tube:#efa232": "main", "ball:#efa232": "main"}, [0.3, 0.66, 0.16, -0.35, 1.5]),
    "mouse": ("#b59c8c", "#ffb3c1", "#f6e9dc", {"#8f786b": "main"}, [0, 0.27, 0, 0, 0.4]),
}
MAKE = dict(dinos.CAST)
if friends:
    CAST.update(friends.PALETTE)
    MAKE.update(friends.CAST)


def make(name):
    main, dark, belly, tints, hat = CAST[name]
    kit.ZONES = kit.zones(main, dark, belly, tints)
    kit.VOX = 0.65 if name == "bruuno" else 1.0  # else threads stay between his lips when the mouth opens
    rig = MAKE[name]()
    kit.ZONES, kit.VOX = None, 1.0
    top = max(v.co.z for v in rig.children[0].data.vertices)
    return rig, {"main": main, "dark": dark, "belly": belly, "height": round(top, 3), "hat": hat}


if __name__ == "__main__":
    t = time.time()
    names = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else list(CAST)
    out = os.path.join(HERE, "..", "out")
    os.makedirs(out, exist_ok=True)
    kit.clear()
    kit.DETAIL = 0.75
    info = {n: make(n)[1] for n in names}
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, "cast.glb"), export_format="GLB", export_yup=True, export_animations=False,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_attributes=True, export_texcoords=False,
                              export_def_bones=False, export_rest_position_armature=True)
    if len(names) == len(CAST):
        with open(os.path.join(HERE, "../../../games/dino-day/src/assets/cast.json"), "w") as f:
            f.write("{\n" + ",\n".join(f"  {json.dumps(n)}: {json.dumps(v)}" for n, v in info.items()) + "\n}\n")
    print("done in", round(time.time() - t), "s")
