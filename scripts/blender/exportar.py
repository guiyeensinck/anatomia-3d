"""Exporta el sistema musculoesquelético de Z-Anatomy a GLB (Draco) + manifest.json.

Uso:
  blender -b --disable-autoexec source/z-anatomy/Z-Anatomy/Startup.blend \
      --python scripts/blender/exportar.py -- <dir_salida> <TA2.csv>

Una malla por estructura. El nombre del nodo en el GLB es el ID estable:
  <slug-del-nombre-en-ingles>[_l|_r]            estructuras
  <slug>_<o|e><n>[_l|_r]                        áreas de origen (o) / inserción (e)
Los IDs no llevan puntos porque el GLTFLoader de three.js los elimina.
"""
import bpy, bmesh, csv, json, os, re, sys, unicodedata
from mathutils import Matrix

OUT, TA2 = sys.argv[sys.argv.index("--") + 1:][:2]
os.makedirs(OUT, exist_ok=True)

COL_HUESOS = "1: Skeletal system"
COL_INSERCIONES = "2: Muscular insertions"
COL_ARTIC = "3: Joints"
COL_MUSCULOS = "4: Muscular system"
TOPS = [COL_HUESOS, COL_INSERCIONES, COL_ARTIC, COL_MUSCULOS]
ARCHIVO = {COL_HUESOS: "huesos", COL_INSERCIONES: "inserciones",
           COL_ARTIC: "articulaciones", COL_MUSCULOS: "musculos"}

# Modificadores que definen la forma; el resto (hooks, booleanos de corte) se descarta.
MODS_OK = {"SUBSURF", "SOLIDIFY", "SKIN", "MIRROR"}

# Presupuesto de triángulos por malla: (proporción, mínimo sin tocar, máximo)
DECIMAR = {
    "huesos": (0.5, 1500, 9000),
    "articulaciones": (0.6, 800, 3000),
    "musculos": (0.35, 600, 4500),
    "inserciones": (0.5, 150, 400),
}

REGIONES = [  # (colección de Z-Anatomy, región) — gana la primera que coincida
    ("upper limb", "miembro-superior"), ("lower limb", "miembro-inferior"),
    ("Back", "espalda"), ("Head", "cabeza"), ("Neck", "cuello"),
    ("Thorax", "tronco"), ("Abdomen", "tronco"), ("Pelvis", "tronco"), ("Trunk", "tronco"),
]


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def partir_nombre(nombre, top):
    """-> (base, lado, insercion) o None si no es una estructura exportable."""
    if top == COL_INSERCIONES:
        m = re.match(r"^(.*)\.([oe])(\d*)([lr])$", nombre)
        if not m:
            return None
        return m.group(1), m.group(4), (m.group(2), m.group(3))
    m = re.match(r"^(.*)\.([a-z0-9]+)$", nombre)
    if not m:
        return nombre, None, None
    if m.group(2) in ("l", "r"):
        return m.group(1), m.group(2), None
    return None  # .j etiquetas, .i relieves óseos, .g grupos, .t/.s textos


# ---------- nombres en español y latín (TA2) ----------
ta2 = {}
with open(TA2, encoding="utf-8-sig") as f:
    for i, linea in enumerate(f):
        campos = linea.strip().strip('"').split(";")
        if i == 0 or len(campos) < 5:
            continue
        en = campos[1].strip().lower()
        if en and en not in ta2:
            ta2[en] = {"ta2": campos[0], "la": campos[2].strip(), "es": campos[4].strip()}


def buscar_ta2(base):
    b = base.strip("()").strip().lower()
    for cand in (b, b + " muscle", re.sub(r" muscle$", "", b)):
        if cand in ta2:
            return ta2[cand]
    return None


# ---------- selección ----------
fuentes = []
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    cols = [c.name for c in o.users_collection]
    top = next((t for t in TOPS if t in cols), None)
    if not top:
        continue
    partes = partir_nombre(o.name, top)
    if not partes or len(o.data.polygons) == 0:
        continue
    fuentes.append((o, top, cols, partes))
print(f"[exportar] {len(fuentes)} estructuras seleccionadas")

# ---------- escena temporal: copias sin padre, con la transformación global ----------
escena = bpy.data.scenes.new("exportar")
bpy.context.window.scene = escena
cols_salida = {}
for top in TOPS:
    c = bpy.data.collections.new(ARCHIVO[top])
    escena.collection.children.link(c)
    cols_salida[top] = c

copias = []
for o, top, cols, partes in fuentes:
    c = o.copy()
    c.parent = None
    c.matrix_world = o.matrix_world.copy()
    c.hide_viewport = False
    c.hide_render = False
    for m in list(c.modifiers):
        # en las áreas de inserción el subsurf multiplica x14 los triángulos sin aportar forma
        if m.type not in MODS_OK or (top == COL_INSERCIONES and m.type == "SUBSURF"):
            c.modifiers.remove(m)
        else:
            m.show_viewport = True
            if m.type == "SUBSURF":
                m.levels = min(m.levels, 1)
    cols_salida[top].objects.link(c)
    copias.append(c)

dg = bpy.context.evaluated_depsgraph_get()
dg.update()

# ---------- materiales simples (la app define los colores) ----------
def material(nombre, rgb):
    m = bpy.data.materials.new("m_" + nombre)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    return m


MATS = {
    "hueso": material("hueso", (0.89, 0.85, 0.74)),
    "cartilago": material("cartilago", (0.72, 0.83, 0.86)),
    "ligamento": material("ligamento", (0.80, 0.80, 0.72)),
    "capsula": material("capsula", (0.75, 0.78, 0.82)),
    "musculo": material("musculo", (0.66, 0.22, 0.20)),
    "tendon": material("tendon", (0.90, 0.88, 0.80)),
    "bursa": material("bursa", (0.55, 0.70, 0.85)),
    "fascia": material("fascia", (0.85, 0.82, 0.78)),
    "origen": material("origen", (0.85, 0.30, 0.25)),
    "insercion": material("insercion", (0.25, 0.45, 0.85)),
}


def clasificar_material(nombre, top):
    n = (nombre or "").lower()
    if top == COL_INSERCIONES:
        return "origen" if n.startswith("origin") else "insercion"
    if n.startswith("tendon"):
        return "tendon"
    if n.startswith("cartilage"):
        return "cartilago"
    if n.startswith("ligament") or n.startswith("suture"):
        return "ligamento"
    if n.startswith("articular capsule"):
        return "capsula"
    if n.startswith("bursa") or n.startswith("fat"):
        return "bursa"
    if n.startswith("fascia"):
        return "fascia"
    if top == COL_MUSCULOS:
        return "musculo"
    if top == COL_ARTIC:
        return "ligamento"
    return "hueso"


def capa_de(top, cols, mats, base):
    if top == COL_INSERCIONES:
        return "inserciones"
    principal = next((m for m in mats if m != "tendon"), mats[0] if mats else "hueso")
    if top == COL_HUESOS:
        return "cartilagos" if principal == "cartilago" else "huesos"
    if top == COL_ARTIC:
        return "ligamentos" if principal == "ligamento" else "articulaciones"
    # sistema muscular
    if principal == "tendon":
        return "tendones"
    if principal == "musculo":
        return "musculos-superficiales" if "Superficial muscles" in cols else "musculos-profundos"
    return {"bursa": "bursas", "fascia": "fascias", "capsula": "vainas-tendinosas",
            "ligamento": "ligamentos", "cartilago": "cartilagos"}.get(principal, "fascias")


# ---------- hornear geometría ----------
manifest = []
ids = {}
finales = []
for c, (o, top, cols, (base, lado, ins)) in zip(copias, fuentes):
    ev = c.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    mw = c.matrix_world.copy()
    me.transform(mw)
    if mw.determinant() < 0:
        me.flip_normals()
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    while me.color_attributes:
        me.color_attributes.remove(me.color_attributes[0])
    mats_src = [m.name if m else "" for m in me.materials]
    clases = [clasificar_material(n, top) for n in mats_src] or [clasificar_material("", top)]
    me.materials.clear()
    for k in clases:
        me.materials.append(MATS[k])
    me.shade_smooth()

    c.modifiers.clear()
    c.data = me
    c.matrix_world = Matrix.Identity(4)

    archivo = ARCHIVO[top]
    ratio, minimo, maximo = DECIMAR[archivo]
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    objetivo = min(max(tris * ratio, minimo), maximo)
    if tris > objetivo * 1.05:
        d = c.modifiers.new("decimar", "DECIMATE")
        d.ratio = objetivo / tris
        d.use_collapse_triangulate = True

    ident = slug(base)
    if ins:
        ident += f"_{ins[0]}{ins[1]}"
    if lado:
        ident += f"_{lado}"
    if ident in ids:
        raise SystemExit(f"ID duplicado: {ident} ({o.name} / {ids[ident]})")
    ids[ident] = o.name
    c.name = ident
    if c.name != ident:
        raise SystemExit(f"Nombre truncado o en conflicto: {ident} -> {c.name}")
    me.name = ident

    t = buscar_ta2(base)
    grupos = [g for g in cols if g not in TOPS]
    region = next((r for clave, r in REGIONES if any(clave in g for g in grupos)), None)
    entrada = {
        "id": ident,
        "archivo": archivo + ".glb",
        "capa": capa_de(top, cols, clases, base),
        "lado": {"l": "izquierdo", "r": "derecho"}.get(lado),
        "nombre_en": base.strip(),
        "nombre_es": t["es"] if t else None,
        "nombre_la": t["la"] if t else None,
        "ta2": t["ta2"] if t else None,
        "region": region,
        "grupos_fuente": sorted(grupos),
        "nervio_fuente": sorted(g for g in grupos if re.search(r"\bnerves?\b", g, re.I)),
        "accion_fuente": next((n for n in mats_src if n and not n.lower().startswith("tendon")), None),
        "materiales": clases,
        "padre_fuente": o.parent.name if o.parent else None,
    }
    if ins:
        entrada["insercion"] = {"tipo": "origen" if ins[0] == "o" else "insercion",
                                "indice": int(ins[1]) if ins[1] else None,
                                "musculo_base": slug(base)}
    manifest.append(entrada)
    finales.append((c, entrada))

dg = bpy.context.evaluated_depsgraph_get()
dg.update()

total = {}
for c, e in finales:
    ev = c.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    e["triangulos"] = len(me.loop_triangles)
    xs = [v.co for v in me.vertices]
    mn = [min(v[i] for v in xs) for i in range(3)]
    mx = [max(v[i] for v in xs) for i in range(3)]
    # a ejes de glTF/three (Y arriba): (x, z, -y)
    cen = [(mn[i] + mx[i]) / 2 for i in range(3)]
    tam = [mx[i] - mn[i] for i in range(3)]
    e["centro"] = [round(cen[0], 4), round(cen[2], 4), round(-cen[1], 4)]
    e["tamano"] = [round(tam[0], 4), round(tam[2], 4), round(tam[1], 4)]
    ev.to_mesh_clear()
    total[e["archivo"]] = total.get(e["archivo"], 0) + e["triangulos"]

# ---------- vínculos de inserciones ----------
por_id = {e["id"]: e for e in manifest}
nombre_a_id = {v: k for k, v in ids.items()}
for e in manifest:
    if "insercion" in e:
        sufijo = "_" + ("l" if e["lado"] == "izquierdo" else "r")
        mid = e["insercion"].pop("musculo_base") + sufijo
        e["insercion"]["musculo"] = mid if mid in por_id else None
        e["insercion"]["hueso"] = nombre_a_id.get(e["padre_fuente"])

# ---------- exportar ----------
for top in TOPS:
    nombre = ARCHIVO[top]
    ruta = os.path.join(OUT, nombre + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=ruta,
        export_format="GLB",
        collection=nombre,
        export_apply=True,
        export_yup=True,
        export_texcoords=False,
        export_normals=True,
        export_materials="EXPORT",
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
    )
    print(f"[exportar] {nombre}.glb  {os.path.getsize(ruta) / 1e6:.2f} MB  {total.get(nombre + '.glb', 0)} tris")

manifest.sort(key=lambda e: e["id"])
with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump({
        "fuente": "Z-Anatomy (CC BY-SA 4.0), derivado de BodyParts3D (CC BY 4.0)",
        "triangulos": total,
        "estructuras": manifest,
    }, f, ensure_ascii=False, separators=(",", ":"))
sin_es = sum(1 for e in manifest if not e["nombre_es"])
print(f"[exportar] manifest: {len(manifest)} estructuras, {sin_es} sin nombre en español, "
      f"{sum(total.values())} triángulos en total")
