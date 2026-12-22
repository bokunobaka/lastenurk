# Cycles pictures of the cast: blender -b -P preview.py -- <out.png> <name> [name...]
# LOOK=x,y,z,tx,ty,tz close-up; YAW=degrees (comma list = one figure per angle); SIZE=1100x1000; POSE=raw (as built: lids shut, all mouths)
import sys, os, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kit
from kit import *
from render import *
import cast
args = sys.argv[sys.argv.index("--") + 1:]
out, names = args[0], args[1:]
t0 = time.time()
kit.LOD = float(os.environ.get("LOD", 1))
clear()
if not os.path.exists(kit.LACE):
    kit.lace_picture()
W, H = map(int, os.environ.get("SIZE", "1100x1000").split("x"))
cycles(W, H, int(os.environ.get("SAMPLES", 64))); studio(sky=(0.95, 0.93, 1.0), floor=(0.75, 0.72, 0.85))
yaws = [float(y) for y in os.environ.get("YAW", "0").split(",")]
def show(n, yaw):
    if n not in cast.CAST:
        return cast.PROPS[n]()
    rig = cast.CAST[n]()
    crown = None if n.endswith(("Pj", "Winter")) else cast.CROWNS.get(n)
    if crown:
        c = crown()
        h = rig.get("head", 1); c.location = (0, 0.01, 1.03 - rig.get("drop", 0) + 0.592 * 0.77 * h); c.scale = (0.72 * h,) * 3; c.parent = rig
    if os.environ.get("POSE") != "raw" and "mOpen" in rig.pose.bones:
        for b in rig.pose.bones:
            b.rotation_mode = "XYZ"
        for s in "LR":
            if "lidL" in rig.pose.bones:
                rig.pose.bones["lid" + s].rotation_euler.x = math.radians(-64)
            rig.pose.bones["arm" + s].rotation_euler.z = math.radians(0)
        for m in os.environ.get("HIDE", "mOpen,mO,shutL,shutR").split(","):
            rig.pose.bones[m].scale = (0.001,) * 3
    return rig
step_ = float(os.environ.get("GAP", 1.05))
k = 0
total = len(names) * len(yaws)
for n in names:
    for y in yaws:
        o = show(n, y)
        o.rotation_euler.z = math.radians(y)
        o.location.x = (k - (total - 1) / 2) * step_
        k += 1
print("built", round(time.time() - t0), "s")
v = [float(x) for x in os.environ["LOOK"].split(",")] if os.environ.get("LOOK") else [0, 1.05, 4.6, 0, 0.88, 0]
shot(v[:3], v[3:], out, 60)
print("rendered", round(time.time() - t0), "s")
