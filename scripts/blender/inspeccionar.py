"""Inspecciona el .blend fuente: colecciones, cantidad de objetos, tipos y triángulos.
Uso: blender -b --disable-autoexec source/.../Startup.blend --python scripts/blender/inspeccionar.py -- salida.json
"""
import bpy, json, sys
from collections import Counter

out = sys.argv[sys.argv.index("--") + 1]


def tris(o):
    if o.type != "MESH":
        return 0
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def walk(col, depth=0, path=""):
    p = f"{path}/{col.name}" if path else col.name
    objs = list(col.objects)
    node = {
        "name": col.name,
        "path": p,
        "types": dict(Counter(o.type for o in objs)),
        "tris": sum(tris(o) for o in objs),
        "sample": [o.name for o in objs[:6]],
        "children": [walk(c, depth + 1, p) for c in col.children],
    }
    return node


scene = bpy.context.scene
objs = list(bpy.data.objects)
info = {
    "blender": bpy.app.version_string,
    "scenes": [s.name for s in bpy.data.scenes],
    "total_objects": len(objs),
    "types": dict(Counter(o.type for o in objs)),
    "total_tris": sum(tris(o) for o in objs),
    "materials": len(bpy.data.materials),
    "tree": walk(scene.collection),
    "objects": [
        {
            "name": o.name,
            "type": o.type,
            "tris": tris(o),
            "parent": o.parent.name if o.parent else None,
            "cols": [c.name for c in o.users_collection],
            "mats": [m.name for m in o.data.materials if m] if o.type == "MESH" else [],
            "mods": [m.type for m in o.modifiers] if o.type == "MESH" else [],
        }
        for o in objs
    ],
}
with open(out, "w") as f:
    json.dump(info, f, ensure_ascii=False)
print("OK", len(objs), "objetos")
