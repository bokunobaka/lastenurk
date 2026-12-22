"""Everything there is: CAST (with bones), CROWNS, PROPS. Each file brings its own dictionaries."""
import importlib, os, traceback
CAST, CROWNS, PROPS = {}, {}, {}
for name in ("frida", "mia_lenna", "eliise_kertu", "pyjamas", "dragon", "outdoors", "rooms"):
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
