# blender -b -P preview.py -- <out dir> [names]
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import clear
from dinos import CAST
from render import *
args = sys.argv[sys.argv.index("--") + 1:]
out, names = args[0], args[1:] or list(CAST)
clear(); cycles(1500, 800); studio()
x = 0
t = time.time()
for i, n in enumerate(names):
    for k, yaw in enumerate((25, 80)):
        o = CAST[n]()
        o.location.x = (i * 2 + k) * 2.6 - (len(names) * 2 - 1) * 1.3
        o.rotation_euler.z = math.radians(yaw)
print("built", time.time() - t)
w = len(names) * 5.2
big = "bruuno" in names
if os.environ.get("LOOK"):  # LOOK=x,y,z,tx,ty,tz for a close-up
    v = [float(k) for k in os.environ["LOOK"].split(",")]
    shot(v[:3], v[3:], f"{out}/{'-'.join(names)}.png", 50)
else:
    shot((0, 2.2 if not big else 3.2, w * 1.5 + 2), (0, 1.0 if not big else 2.2, 0), f"{out}/{'-'.join(names)}.png", 50)
print("rendered", time.time() - t)
