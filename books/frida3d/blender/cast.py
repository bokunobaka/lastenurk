"""Everything there is: CAST (with bones), CROWNS, PROPS. Each file brings its own dictionaries."""
import importlib, os, traceback
CAST, CROWNS, PROPS = {}, {}, {}
TRIALS = set()  # heads to choose from (faces.py): built only when named
WINTRY = set()  # what only the two winter books need
# models-winter.glb: everything from family.py and xmas.py, and these from the day book
SHARED = """frida fridaPj roomBed roomLiving roomDining curtains curtainsClosed bed blanket nightstand lampBed rug stool armchair bookcase
fireplace plant tableDining chairRoyal glassMilk picture chandelier teddy castle flag houseMia houseLenna houseEliise houseKertu cloud
fence lamp spoon""".split()
for name in ("frida", "mia_lenna", "eliise_kertu", "pyjamas", "family", "xmas", "dragon", "outdoors", "rooms", "faces"):
    try:
        m = importlib.import_module(name)
    except ModuleNotFoundError as e:
        if e.name != name:
            raise
        continue
    except Exception:
        if os.environ.get("STRICT"):
            raise
        traceback.print_exc()  # somebody is still working on that file: the others can be looked at
        continue
    CAST |= getattr(m, "CAST", {}); CROWNS |= getattr(m, "CROWNS", {}); PROPS |= getattr(m, "PROPS", {})
    if name in ("family", "xmas"):
        for d in ("CAST", "CROWNS", "PROPS"):
            WINTRY |= set(getattr(m, d, {}))
    if name == "faces":
        TRIALS |= set(m.CAST)
