"""Everything there is: CAST (with bones), CROWNS, PROPS. Each file brings its own dictionaries."""
import importlib, os, traceback
CAST, CROWNS, PROPS = {}, {}, {}
WINTRY = set()  # what only the two winter books need
# models-winter.glb: everything from family.py and xmas.py, and these from the day book
SHARED = """frida fridaPj roomBed roomLiving roomDining curtains curtainsClosed bed blanket nightstand lampBed rug stool armchair bookcase
fireplace plant tableDining chairRoyal glassMilk picture chandelier teddy castle flag houseMia houseLenna houseEliise houseKertu cloud
fence lamp spoon""".split()
# the five outings (zoo, beach, funfair, doctor, tooth) load up to three sets: "outing" (the family and home, below, and outing.py),
# "friends" (light, for crowds) and one of their own, everything from <book>.py
OUTING = """frida fridaPj ema isa uku ukuPj roomBed roomLiving roomDining curtains curtainsClosed bed blanket nightstand lampBed rug stool armchair bookcase
plant tableDining chairRoyal glassMilk glassJuice picture teddy bookOpen toybox castle flag houseMia houseLenna houseEliise houseKertu cloud
tree treePink bush hedge grass flowerPink flowerWhite flowerBlue flowerYellow tulips fence lamp butterfly butterflyWing""".split()
BOOKS = ("zoo", "beach", "funfair", "doctor", "tooth", "meet", "sleepover")
SETS = {"outing": set(OUTING), "friends": {"mia", "lenna", "eliise", "kertu"}, **{b: set() for b in BOOKS}}
for name in ("frida", "mia_lenna", "eliise_kertu", "pyjamas", "family", "xmas", "dragon", "outdoors", "rooms", "outing", *BOOKS):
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
    if name in SETS:
        for d in ("CAST", "CROWNS", "PROPS"):
            SETS[name] |= set(getattr(m, d, {}))
OWN = set().union(*(SETS[n] for n in BOOKS), SETS["outing"] - set(OUTING))  # not for the day book
