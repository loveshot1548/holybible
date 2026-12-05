import bpy
import math
import os
import json

# =====================================================================
# 0. 기본 경로 및 정품 LEGO ABS 컬러 팔레트
# =====================================================================
BASE_DIR = os.path.abspath("./public/models")

COLORS = {
    "red": (0.72, 0.02, 0.02, 1.0),
    "dark_red": (0.38, 0.01, 0.02, 1.0),
    "blue": (0.01, 0.22, 0.68, 1.0),
    "sky": (0.08, 0.52, 0.90, 1.0),
    "cyan": (0.01, 0.55, 0.72, 1.0),
    "navy": (0.02, 0.06, 0.22, 1.0),
    "yellow": (0.94, 0.68, 0.02, 1.0),
    "gold": (0.88, 0.62, 0.08, 1.0),
    "orange": (0.92, 0.28, 0.02, 1.0),
    "green": (0.03, 0.30, 0.09, 1.0),
    "dark_green": (0.01, 0.16, 0.05, 1.0),
    "lime": (0.18, 0.65, 0.12, 1.0),
    "olive": (0.24, 0.32, 0.08, 1.0),
    "pink": (0.90, 0.30, 0.55, 1.0),
    "magenta": (0.68, 0.06, 0.38, 1.0),
    "purple": (0.35, 0.08, 0.65, 1.0),
    "lavender": (0.58, 0.42, 0.85, 1.0),
    "white": (0.90, 0.92, 0.94, 1.0),
    "cream": (0.92, 0.86, 0.70, 1.0),
    "tan": (0.76, 0.62, 0.40, 1.0),
    "nougat": (0.55, 0.22, 0.07, 1.0),
    "brown": (0.18, 0.07, 0.02, 1.0),
    "dark_brown": (0.09, 0.03, 0.01, 1.0),
    "grey": (0.42, 0.45, 0.48, 1.0),
    "dark_grey": (0.14, 0.16, 0.18, 1.0),
    "black": (0.02, 0.02, 0.025, 1.0),
    "silver": (0.68, 0.72, 0.76, 1.0),
    "rubber": (0.015, 0.015, 0.018, 1.0),
    "glass": (0.06, 0.14, 0.24, 1.0),
    "light_front": (1.0, 0.95, 0.65, 1.0),
    "light_rear": (0.95, 0.05, 0.05, 1.0),
    "siren_blue": (0.05, 0.35, 1.0, 1.0),
}

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def get_mat(color_key, mat_type="abs"):
    name = f"lego_{color_key}_{mat_type}"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    col = COLORS.get(color_key, (0.8, 0.8, 0.8, 1.0))
    bsdf.inputs["Base Color"].default_value = col

    if mat_type == "abs":
        bsdf.inputs["Roughness"].default_value = 0.16
        bsdf.inputs["Metallic"].default_value = 0.02
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.85
            bsdf.inputs["Coat Roughness"].default_value = 0.10
        elif "Clearcoat" in bsdf.inputs:
            bsdf.inputs["Clearcoat"].default_value = 0.85
    elif mat_type == "rubber":
        bsdf.inputs["Roughness"].default_value = 0.82
        bsdf.inputs["Metallic"].default_value = 0.0
    elif mat_type == "metal":
        bsdf.inputs["Roughness"].default_value = 0.22
        bsdf.inputs["Metallic"].default_value = 0.85
    elif mat_type == "glass":
        bsdf.inputs["Roughness"].default_value = 0.06
        bsdf.inputs["Alpha"].default_value = 0.65
        mat.blend_method = 'BLEND'
    elif mat_type == "emissive":
        bsdf.inputs["Roughness"].default_value = 0.12
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = col
            bsdf.inputs["Emission Strength"].default_value = 2.4
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = col
            bsdf.inputs["Emission Strength"].default_value = 2.4
    return mat

def apply_bevel(obj, w=0.012):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = w
    mod.segments = 1
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()

def add_brick(loc, size, col, mat_type="abs", studs=False, sg=(2, 2), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(get_mat(col, mat_type))
    apply_bevel(obj, min(size) * 0.07)
    if studs:
        nx, ny = sg
        top_z = loc[2] + size[2] / 2.0
        for ix in range(nx):
            for iy in range(ny):
                sx = loc[0] - size[0] / 2.0 + (ix + 0.5) * (size[0] / nx)
                sy = loc[1] - size[1] / 2.0 + (iy + 0.5) * (size[1] / ny)
                bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.055, depth=0.038, location=(sx, sy, top_z + 0.019))
                st = bpy.context.active_object
                st.data.materials.append(get_mat(col, mat_type))
                bpy.ops.object.shade_smooth()
    return obj

def add_cyl(loc, radius, depth, col, mat_type="abs", rot=(0, 0, 0), verts=14):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.data.materials.append(get_mat(col, mat_type))
    bpy.ops.object.shade_smooth()
    return obj

def add_sphere(loc, radius, col, mat_type="abs", scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    obj.data.materials.append(get_mat(col, mat_type))
    bpy.ops.object.shade_smooth()
    return obj

def add_cone(loc, r1, r2, depth, col, mat_type="abs", rot=(0, 0, 0), verts=12):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.data.materials.append(get_mat(col, mat_type))
    bpy.ops.object.shade_smooth()
    return obj

def add_slope(loc, size, col, mat_type="abs", rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new("Slope")
    obj = bpy.data.objects.new("Slope", mesh)
    bpy.context.collection.objects.link(obj)
    w, d, h = size[0] / 2, size[1] / 2, size[2] / 2
    verts = [
        (-w, -d, -h), (w, -d, -h), (w, d, -h), (-w, d, -h),
        (-w, -d, h), (w, -d, h),
        (-w, d, -h + size[2] * 0.25), (w, d, -h + size[2] * 0.25)
    ]
    faces = [(0,1,2,3),(4,5,6,7),(0,1,5,4),(2,3,6,7),(0,3,6,4),(1,2,7,5)]
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(get_mat(col, mat_type))
    apply_bevel(obj, 0.01)
    return obj

def add_wheel(loc, r=0.22, w=0.16):
    add_cyl(loc, r, w, "rubber", "rubber", rot=(0, math.pi / 2, 0), verts=16)
    add_cyl(loc, r * 0.58, w + 0.015, "silver", "metal", rot=(0, math.pi / 2, 0), verts=12)

def export_asset(category, asset_id, label, manifest):
    folder = os.path.join(BASE_DIR, category)
    os.makedirs(folder, exist_ok=True)
    filename = f"{asset_id}.glb"
    filepath = os.path.join(folder, filename)
    bpy.ops.export_scene.gltf(filepath=filepath, export_format='GLB', export_apply=True, export_yup=True)
    manifest[category].append({"id": asset_id, "label": label, "url": f"/models/{category}/{filename}"})
    print(f"  [OK] {category}/{filename} ({label})")

# =====================================================================
# 1. 차량 22종 빌더
# =====================================================================
VEHICLES = [
    ("taxi", "택시", "car", "yellow", "black", "taxi"),
    ("firetruck", "소방차", "heavy", "red", "white", "ladder"),
    ("ambulance", "구급차", "van", "white", "red", "siren"),
    ("police_car", "경찰차", "car", "white", "navy", "siren"),
    ("city_bus", "버스", "bus", "blue", "white", "single"),
    ("passenger_car", "승용차", "car", "silver", "dark_grey", "none"),
    ("sedan", "세단", "car", "sky", "black", "none"),
    ("sports_car", "스포츠카", "sport", "red", "black", "spoiler"),
    ("double_decker_bus", "2층버스", "bus", "red", "cream", "double"),
    ("kindergarten_bus", "유치원버스", "bus", "yellow", "orange", "mini"),
    ("van", "승합차", "van", "grey", "black", "none"),
    ("mixer_truck", "레미콘", "heavy", "orange", "white", "mixer"),
    ("cargo_truck", "트럭", "heavy", "blue", "grey", "cargo"),
    ("excavator", "포크레인", "heavy", "yellow", "dark_grey", "excavator"),
    ("suv", "SUV", "suv", "white", "black", "rack"),
    ("bulldozer", "불도저", "heavy", "yellow", "black", "blade"),
    ("supercar", "슈퍼카", "sport", "cyan", "black", "gt"),
    ("motorcycle", "오토바이", "bike", "red", "black", "normal"),
    ("delivery_van", "택배차량", "van", "tan", "blue", "box"),
    ("police_bike", "사이카", "bike", "white", "blue", "siren"),
    ("delivery_bike", "배달오토바이", "bike", "orange", "black", "box"),
    ("jeep", "지프", "suv", "olive", "black", "open"),
]

def build_vehicles(manifest):
    for vid, label, arch, c1, c2, feat in VEHICLES:
        clear_scene()
        if arch in ("car", "sport"):
            h_body = 0.24 if arch == "sport" else 0.30
            add_brick((0, 0, 0.20), (1.10, 2.38, 0.14), c2)
            add_brick((0, 0, 0.35), (1.08, 2.26, h_body), c1)
            add_slope((0, 0.74, 0.52), (0.96, 0.72, 0.16), c1)
            add_slope((0, 0.24, 0.66), (0.90, 0.38, 0.28), "glass", "glass")
            add_brick((0, -0.14, 0.66), (0.90, 0.56, 0.28), "glass", "glass")
            add_brick((0, -0.14, 0.82), (0.88, 0.62, 0.07), c1, studs=True, sg=(2, 2))
            if feat == "taxi":
                add_brick((0, -0.10, 0.91), (0.36, 0.16, 0.11), "yellow", "emissive")
            elif feat == "siren":
                add_brick((-0.18, -0.10, 0.90), (0.22, 0.14, 0.10), "light_rear", "emissive")
                add_brick((0.18, -0.10, 0.90), (0.22, 0.14, 0.10), "siren_blue", "emissive")
            elif feat in ("spoiler", "gt"):
                add_brick((-0.34, -1.04, 0.60), (0.06, 0.08, 0.24), c2)
                add_brick((0.34, -1.04, 0.60), (0.06, 0.08, 0.24), c2)
                add_brick((0, -1.08, 0.74), (1.16, 0.22, 0.05), "rose" if feat == "gt" else c2)
                add_brick((0, 1.18, 0.14), (1.14, 0.20, 0.06), "rose" if feat == "gt" else c2)
            for wx in (-0.56, 0.56):
                for wy in (0.72, -0.72):
                    add_wheel((wx, wy, 0.21), 0.21, 0.16)
        elif arch in ("suv", "van"):
            length = 2.68 if arch == "van" else 2.55
            add_brick((0, 0, 0.26), (1.30, length, 0.16), c2)
            add_brick((0, 0, 0.48), (1.28, length - 0.10, 0.34), c1)
            if feat == "box":
                add_brick((0, 0.85, 0.84), (1.18, 0.72, 0.42), "glass", "glass")
                add_brick((0, -0.35, 0.96), (1.32, 1.65, 0.72), c1, studs=True, sg=(2, 3))
            else:
                add_brick((0, -0.15, 0.84), (1.18, length * 0.62, 0.40), "glass", "glass")
                add_brick((0, -0.15, 1.08), (1.22, length * 0.64, 0.08), c1, studs=True, sg=(2, 3))
            if feat == "siren":
                add_brick((-0.20, 0.55, 1.17), (0.24, 0.16, 0.10), "light_rear", "emissive")
                add_brick((0.20, 0.55, 1.17), (0.24, 0.16, 0.10), "siren_blue", "emissive")
                add_brick((0.66, -0.20, 0.58), (0.04, 0.40, 0.12), "red")
                add_brick((0.66, -0.20, 0.58), (0.04, 0.12, 0.40), "red")
            elif feat == "rack":
                add_brick((-0.48, -0.15, 1.14), (0.06, 1.20, 0.06), c2)
                add_brick((0.48, -0.15, 1.14), (0.06, 1.20, 0.06), c2)
            for wx in (-0.66, 0.66):
                for wy in (0.82, -0.82):
                    add_wheel((wx, wy, 0.26), 0.26, 0.18)
        elif arch == "bus":
            length = 2.7 if feat == "mini" else 3.8
            height = 1.65 if feat == "double" else 1.05
            add_brick((0, 0, 0.26), (1.34, length, 0.18), "dark_grey")
            add_brick((0, 0, 0.46), (1.34, length, 0.30), c1)
            add_brick((0, 0, 0.80), (1.30, length - 0.12, 0.42), "glass", "glass")
            if feat == "double":
                add_brick((0, 0, 1.12), (1.34, length, 0.24), c1)
                add_brick((0, 0, 1.42), (1.30, length - 0.12, 0.38), "glass", "glass")
                add_brick((0, 0, 1.66), (1.34, length, 0.10), c1, studs=True, sg=(2, 4))
            else:
                add_brick((0, 0, 1.06), (1.34, length, 0.10), c2, studs=True, sg=(2, 4))
            for wx in (-0.68, 0.68):
                for wy in (length * 0.32, -length * 0.32):
                    add_wheel((wx, wy, 0.26), 0.26, 0.18)
        elif arch == "heavy":
            add_brick((0, 0, 0.28), (1.32, 3.0, 0.20), "dark_grey")
            add_brick((0, 0.95, 0.68), (1.26, 0.92, 0.66), c1, studs=True, sg=(2, 2))
            add_brick((0, 1.38, 0.76), (1.16, 0.10, 0.34), "glass", "glass")
            if feat == "ladder":
                add_brick((0, -0.45, 0.62), (1.26, 1.75, 0.50), c1)
                add_brick((0, -0.25, 1.10), (0.36, 1.95, 0.12), "silver", "metal", rot=(0.25, 0, 0))
                add_brick((0, 0.95, 1.08), (0.48, 0.16, 0.10), "light_rear", "emissive")
            elif feat == "mixer":
                add_cyl((0, -0.45, 0.85), 0.48, 1.55, c2, rot=(math.pi / 2 - 0.2, 0, 0))
            elif feat == "cargo":
                add_brick((0, -0.45, 0.52), (1.28, 1.85, 0.26), c2, studs=True, sg=(2, 3))
            elif feat == "excavator":
                add_brick((0, 0.2, 0.72), (1.1, 1.2, 0.65), c1)
                add_brick((0, 1.15, 1.10), (0.20, 1.10, 0.18), c1, rot=(0.55, 0, 0))
                add_brick((0, 1.75, 0.82), (0.20, 0.90, 0.16), c1, rot=(-0.75, 0, 0))
                add_brick((0, 2.05, 0.38), (0.45, 0.36, 0.32), c2)
            elif feat == "blade":
                add_brick((0, 1.65, 0.38), (1.55, 0.14, 0.58), c2, rot=(0.22, 0, 0))
            for wx in (-0.68, 0.68):
                for wy in (0.95, -0.20, -1.05):
                    add_wheel((wx, wy, 0.28), 0.28, 0.18)
        elif arch == "bike":
            add_wheel((0, 0.52, 0.22), 0.22, 0.12)
            add_wheel((0, -0.52, 0.22), 0.22, 0.12)
            add_brick((0, 0.0, 0.36), (0.24, 0.88, 0.24), c1)
            add_brick((0, 0.38, 0.58), (0.52, 0.08, 0.08), "silver", "metal")
            add_brick((0, 0.52, 0.46), (0.14, 0.08, 0.14), "light_front", "emissive")
            if feat == "box":
                add_brick((0, -0.48, 0.62), (0.44, 0.44, 0.38), c1, studs=True, sg=(2, 2))
            elif feat == "siren":
                add_brick((0, -0.48, 0.56), (0.22, 0.18, 0.14), "siren_blue", "emissive")

        if arch != "bike":
            add_brick((-0.38, 1.15 if arch in ("car","sport") else 1.32, 0.38), (0.22, 0.05, 0.10), "light_front", "emissive")
            add_brick((0.38, 1.15 if arch in ("car","sport") else 1.32, 0.38), (0.22, 0.05, 0.10), "light_front", "emissive")
        export_asset("vehicles", vid, label, manifest)

# =====================================================================
# 2. 식물 & 꽃 22종 빌더
# =====================================================================
PLANTS = [
    ("acacia", "아카시아", "tall", "white", "green"),
    ("tulip", "튤립", "cup", "red", "green"),
    ("rose", "장미", "bush", "red", "dark_green"),
    ("lily", "백합", "cup", "white", "green"),
    ("azalea", "진달래", "bush", "pink", "green"),
    ("forsythia", "개나리", "tall", "yellow", "lime"),
    ("sunflower", "해바라기", "sunflower", "yellow", "brown"),
    ("babys_breath", "안개꽃", "cluster", "white", "lime"),
    ("weed", "잡초", "grass", "lime", "green"),
    ("dandelion", "민들레", "daisy", "yellow", "green"),
    ("daisy", "데이지", "daisy", "white", "yellow"),
    ("lavender", "라벤더", "tall", "lavender", "green"),
    ("hydrangea", "수국", "cluster", "sky", "green"),
    ("cosmos", "코스모스", "daisy", "pink", "yellow"),
    ("marigold", "메리골드", "bush", "orange", "green"),
    ("camellia", "동백꽃", "bush", "dark_red", "dark_green"),
    ("iris", "붓꽃", "cup", "purple", "green"),
    ("peony", "작약", "cluster", "magenta", "green"),
    ("clover", "네잎클로버", "grass", "green", "lime"),
    ("cactus", "선인장", "cactus", "green", "pink"),
    ("fern", "고사리", "grass", "dark_green", "olive"),
    ("lotus", "연꽃", "daisy", "pink", "lime"),
]

def build_plants(manifest):
    for pid, label, arch, c1, c2 in PLANTS:
        clear_scene()
        # 레고 베이스 플레이트
        add_brick((0, 0, 0.04), (0.50, 0.50, 0.08), "green", studs=True, sg=(2, 2))
        if arch == "grass":
            for ang in range(0, 360, 60):
                r = math.radians(ang)
                add_brick((math.cos(r)*0.12, math.sin(r)*0.12, 0.22), (0.06, 0.06, 0.30), c1, rot=(0.25*math.sin(r), 0.25*math.cos(r), 0))
        elif arch == "cactus":
            add_cyl((0, 0, 0.35), 0.12, 0.56, c1)
            add_cyl((0.16, 0, 0.38), 0.07, 0.22, c1, rot=(0, 0.6, 0))
            add_cyl((-0.16, 0, 0.44), 0.07, 0.22, c1, rot=(0, -0.6, 0))
            add_sphere((0, 0, 0.66), 0.07, c2)
        elif arch == "sunflower":
            add_cyl((0, 0, 0.42), 0.04, 0.76, "green")
            add_cyl((0, 0.04, 0.80), 0.14, 0.08, c2, rot=(math.pi/2, 0, 0))
            for i in range(8):
                a = i * math.pi / 4
                add_brick((math.cos(a)*0.20, 0.04, 0.80 + math.sin(a)*0.20), (0.09, 0.04, 0.12), c1)
        elif arch == "tall":
            add_cyl((0, 0, 0.38), 0.035, 0.68, c2)
            for z in (0.44, 0.56, 0.68, 0.78):
                add_brick((0.06, 0, z), (0.10, 0.10, 0.08), c1)
                add_brick((-0.06, 0.05, z - 0.04), (0.10, 0.10, 0.08), c1)
        elif arch == "cluster":
            add_cyl((0, 0, 0.26), 0.04, 0.40, c2)
            for dx, dy, dz in [(0,0,0.52), (0.10,0.08,0.46), (-0.10,0.08,0.46), (0.08,-0.10,0.46), (-0.08,-0.10,0.46)]:
                add_sphere((dx, dy, dz), 0.09, c1)
        else:
            # cup, bush, daisy
            add_cyl((0, 0, 0.24), 0.035, 0.36, "green")
            add_brick((0.10, 0, 0.20), (0.14, 0.06, 0.04), "lime", rot=(0, -0.4, 0))
            add_brick((-0.10, 0, 0.24), (0.14, 0.06, 0.04), "lime", rot=(0, 0.4, 0))
            for i in range(6):
                a = i * math.pi / 3
                add_brick((math.cos(a)*0.11, math.sin(a)*0.11, 0.46), (0.10, 0.10, 0.12 if arch == "cup" else 0.06), c1)
            add_cyl((0, 0, 0.47), 0.07, 0.08, c2)
        export_asset("plants", pid, label, manifest)

# =====================================================================
# 3. 나무 20종 빌더
# =====================================================================
TREES = [
    ("ginkgo_tree", "은행나무", "round", "yellow", "gold", "brown"),
    ("zelkova_tree", "느티나무", "wide", "green", "lime", "brown"),
    ("pine_tree", "소나무", "pine", "dark_green", "green", "dark_brown"),
    ("pear_tree", "배나무", "fruit", "green", "yellow", "brown"),
    ("sakura_tree", "벚꽃나무", "round", "pink", "white", "dark_brown"),
    ("apple_tree", "사과나무", "fruit", "green", "red", "brown"),
    ("maple_tree", "단풍나무", "round", "red", "orange", "dark_brown"),
    ("oak_tree", "참나무", "wide", "green", "olive", "brown"),
    ("birch_tree", "자작나무", "round", "lime", "yellow", "white"),
    ("palm_tree", "야자수", "palm", "lime", "green", "tan"),
    ("willow_tree", "버드나무", "wide", "lime", "green", "brown"),
    ("cypress_tree", "편백나무", "pine", "green", "dark_green", "brown"),
    ("bamboo_tree", "대나무", "bamboo", "lime", "green", "lime"),
    ("peach_tree", "복숭아나무", "fruit", "green", "pink", "brown"),
    ("orange_tree", "오렌지나무", "fruit", "dark_green", "orange", "brown"),
    ("lemon_tree", "레몬나무", "fruit", "green", "yellow", "brown"),
    ("snow_pine", "설원소나무", "pine", "white", "dark_green", "dark_brown"),
    ("olive_tree", "올리브나무", "round", "olive", "green", "tan"),
    ("metasequoia", "메타세쿼이아", "pine", "orange", "nougat", "dark_brown"),
    ("bonsai_tree", "분재나무", "round", "dark_green", "lime", "brown"),
]

def build_trees(manifest):
    for tid, label, arch, c1, c2, trunk_c in TREES:
        clear_scene()
        if arch == "bamboo":
            for bx, by in [(-0.14, 0), (0.14, 0.08), (0, -0.14)]:
                for seg in range(5):
                    add_cyl((bx, by, 0.22 + seg * 0.42), 0.06, 0.38, trunk_c)
                add_brick((bx + 0.14, by, 1.95), (0.34, 0.18, 0.08), c2, studs=True, sg=(2, 1))
        elif arch == "palm":
            for i in range(6):
                add_cyl((i * 0.05, 0, 0.20 + i * 0.32), 0.14 - i * 0.01, 0.30, trunk_c, rot=(0, 0.12, 0))
            for i in range(6):
                a = i * math.pi / 3
                add_brick((0.30 + math.cos(a)*0.48, math.sin(a)*0.48, 2.05), (0.72, 0.24, 0.08), c1, rot=(0, 0.28, a))
        elif arch == "pine":
            add_cyl((0, 0, 0.55), 0.16, 1.10, trunk_c)
            for idx, (z, w) in enumerate([(1.05, 1.35), (1.42, 1.05), (1.78, 0.74), (2.12, 0.42)]):
                add_brick((0, 0, z), (w, w, 0.32), c1 if idx % 2 == 0 else c2, studs=True, sg=(2, 2))
        else:
            add_cyl((0, 0, 0.68), 0.18, 1.36, trunk_c)
            w_scale = 1.25 if arch == "wide" else 1.0
            add_brick((0, 0, 1.35), (1.35 * w_scale, 1.35 * w_scale, 0.32), c1, studs=True, sg=(3, 3))
            add_brick((0, 0, 1.66), (1.05 * w_scale, 1.05 * w_scale, 0.30), c2 if arch != "fruit" else c1, studs=True, sg=(2, 2))
            add_brick((0, 0, 1.94), (0.68 * w_scale, 0.68 * w_scale, 0.24), c1, studs=True, sg=(2, 2))
            if arch == "fruit":
                for fx, fy, fz in [(0.55,0.45,1.26), (-0.55,0.40,1.32), (0.45,-0.55,1.38), (-0.45,-0.45,1.26)]:
                    add_sphere((fx, fy, fz), 0.10, c2)
        export_asset("trees", tid, label, manifest)

# =====================================================================
# 4. 작물 20종 빌더
# =====================================================================
CROPS = [
    ("rice", "벼", "grain", "yellow", "green"),
    ("wheat", "밀", "grain", "gold", "tan"),
    ("pumpkin", "호박", "round", "orange", "green"),
    ("strawberry", "딸기", "bush", "red", "green"),
    ("apple_crop", "사과", "crate", "red", "nougat"),
    ("pear_crop", "배", "crate", "yellow", "nougat"),
    ("corn", "옥수수", "stalk", "yellow", "green"),
    ("watermelon", "수박", "round", "dark_green", "lime"),
    ("oriental_melon", "참외", "round", "yellow", "white"),
    ("sweet_potato", "고구마", "root", "magenta", "green"),
    ("potato", "감자", "root", "tan", "green"),
    ("perilla", "들깨", "bush", "green", "olive"),
    ("tomato", "토마토", "bush", "red", "lime"),
    ("carrot", "당근", "root", "orange", "lime"),
    ("cabbage", "배추", "round", "lime", "white"),
    ("radish", "무", "root", "white", "green"),
    ("grape", "포도", "crate", "purple", "green"),
    ("pepper", "고추", "bush", "red", "green"),
    ("onion", "양파", "root", "cream", "lime"),
    ("garlic", "마늘", "root", "white", "lime"),
]

def build_crops(manifest):
    for cid, label, arch, c1, c2 in CROPS:
        clear_scene()
        add_brick((0, 0, 0.05), (0.76, 0.76, 0.10), "brown", studs=True, sg=(2, 2))
        if arch == "grain":
            for gx in (-0.20, 0, 0.20):
                for gy in (-0.20, 0, 0.20):
                    add_cyl((gx, gy, 0.30), 0.03, 0.42, c2)
                    add_brick((gx, gy, 0.54), (0.08, 0.08, 0.14), c1)
        elif arch == "round":
            add_brick((0, 0, 0.28), (0.46, 0.46, 0.38), c1, studs=True, sg=(2, 2))
            add_cyl((0, 0, 0.50), 0.05, 0.12, c2)
        elif arch == "stalk":
            for gx in (-0.16, 0.16):
                add_cyl((gx, 0, 0.42), 0.05, 0.68, c2)
                add_cyl((gx + 0.08, 0, 0.48), 0.07, 0.24, c1)
        elif arch == "root":
            for rx, ry in [(-0.16, -0.14), (0.16, 0.14), (-0.14, 0.16), (0.14, -0.16)]:
                add_sphere((rx, ry, 0.16), 0.11, c1, scale=(1, 1, 0.8))
                add_brick((rx, ry, 0.30), (0.08, 0.08, 0.16), c2)
        elif arch == "crate":
            add_brick((0, 0, 0.24), (0.64, 0.64, 0.28), c2)
            for fx in (-0.14, 0.14):
                for fy in (-0.14, 0.14):
                    add_sphere((fx, fy, 0.42), 0.12, c1)
        else:
            add_brick((0, 0, 0.26), (0.52, 0.52, 0.30), c2, studs=True, sg=(2, 2))
            for fx, fy in [(0.16,0.16), (-0.16,0.16), (0.16,-0.16), (-0.16,-0.16)]:
                add_sphere((fx, fy, 0.40), 0.08, c1)
        export_asset("crops", cid, label, manifest)

# =====================================================================
# 5. 동물 22종 빌더
# =====================================================================
ANIMALS = [
    ("dog", "개", "quad", "nougat", "brown", "ears_down"),
    ("cat", "고양이", "quad", "orange", "white", "ears_up"),
    ("goat", "염소", "quad", "white", "tan", "horns"),
    ("lion", "사자", "quad", "yellow", "nougat", "mane"),
    ("tiger", "호랑이", "quad", "orange", "black", "stripe"),
    ("crocodile", "악어", "croc", "green", "lime", "none"),
    ("elephant", "코끼리", "quad", "grey", "white", "trunk"),
    ("mole", "두더지", "mole", "dark_brown", "pink", "none"),
    ("snake", "뱀", "snake", "lime", "yellow", "none"),
    ("fox", "여우", "quad", "orange", "white", "ears_up"),
    ("cheetah", "치타", "quad", "yellow", "black", "stripe"),
    ("eagle", "독수리", "bird", "brown", "white", "wings"),
    ("whale", "고래", "marine", "blue", "white", "big"),
    ("dolphin", "돌고래", "marine", "sky", "white", "fin"),
    ("shark", "상어", "marine", "grey", "white", "fin"),
    ("tuna", "참치", "marine", "navy", "silver", "fish"),
    ("tropical_fish", "열대어", "marine", "orange", "white", "fish"),
    ("panda", "판다", "quad", "white", "black", "ears_up"),
    ("rabbit", "토끼", "quad", "white", "pink", "long_ears"),
    ("sheep", "양", "quad", "white", "black", "wool"),
    ("penguin", "펭귄", "bird", "black", "white", "penguin"),
    ("giraffe", "기린", "quad", "yellow", "brown", "tall_neck"),
]

def build_animals(manifest):
    for aid, label, arch, c1, c2, feat in ANIMALS:
        clear_scene()
        if arch == "quad":
            body_z = 0.42 if feat in ("trunk", "tall_neck") else 0.30
            add_brick((0, 0, body_z), (0.46, 0.72, 0.34), c1, studs=True, sg=(2, 3))
            for lx in (-0.16, 0.16):
                for ly in (0.24, -0.24):
                    add_brick((lx, ly, body_z * 0.4), (0.14, 0.14, body_z * 0.8), c2 if feat == "panda" else c1)
            head_z = body_z + (0.68 if feat == "tall_neck" else 0.24)
            if feat == "tall_neck":
                add_brick((0, 0.34, body_z + 0.34), (0.16, 0.16, 0.60), c1)
            add_brick((0, 0.42, head_z), (0.38, 0.36, 0.34), c1, studs=True, sg=(2, 2))
            add_brick((-0.10, 0.61, head_z + 0.04), (0.06, 0.03, 0.06), "black")
            add_brick((0.10, 0.61, head_z + 0.04), (0.06, 0.03, 0.06), "black")
            if feat == "mane":
                add_brick((0, 0.38, head_z), (0.52, 0.18, 0.50), c2)
            elif feat == "trunk":
                add_brick((0, 0.66, head_z - 0.12), (0.12, 0.14, 0.38), c1, rot=(0.35, 0, 0))
                add_brick((-0.26, 0.38, head_z), (0.16, 0.08, 0.34), c1)
                add_brick((0.26, 0.38, head_z), (0.16, 0.08, 0.34), c1)
            elif feat == "long_ears":
                add_brick((-0.10, 0.40, head_z + 0.28), (0.08, 0.06, 0.28), c1)
                add_brick((0.10, 0.40, head_z + 0.28), (0.08, 0.06, 0.28), c1)
            elif feat == "horns":
                add_cone((-0.12, 0.40, head_z + 0.24), 0.05, 0.01, 0.18, c2)
                add_cone((0.12, 0.40, head_z + 0.24), 0.05, 0.01, 0.18, c2)
            else:
                add_brick((-0.16, 0.40, head_z + 0.20), (0.10, 0.08, 0.12), c2)
                add_brick((0.16, 0.40, head_z + 0.20), (0.10, 0.08, 0.12), c2)
        elif arch == "croc":
            add_brick((0, 0, 0.16), (0.44, 1.15, 0.20), c1, studs=True, sg=(2, 4))
            add_brick((0, 0.72, 0.18), (0.34, 0.42, 0.18), c1)
            add_brick((0, -0.78, 0.14), (0.24, 0.48, 0.14), c2)
            for lx in (-0.24, 0.24):
                for ly in (0.32, -0.32):
                    add_brick((lx, ly, 0.08), (0.12, 0.16, 0.14), c1)
        elif arch == "mole":
            add_brick((0, 0, 0.10), (0.64, 0.64, 0.16), "brown")
            add_cyl((0, 0, 0.28), 0.20, 0.34, c1)
            add_sphere((0, 0.20, 0.34), 0.06, c2)
        elif arch == "snake":
            for i in range(6):
                add_brick((math.sin(i * 0.9) * 0.18, -0.5 + i * 0.22, 0.10), (0.18, 0.22, 0.14), c1 if i % 2 == 0 else c2)
        elif arch == "bird":
            add_brick((0, 0, 0.34), (0.36, 0.34, 0.48), c1)
            add_brick((0, 0.16, 0.32), (0.26, 0.06, 0.36), c2)
            add_brick((0, 0.04, 0.64), (0.28, 0.28, 0.24), c2 if feat == "wings" else c1)
            add_cone((0, 0.22, 0.62), 0.06, 0.01, 0.14, "yellow", rot=(math.pi / 2, 0, 0))
            if feat == "wings":
                add_brick((-0.44, 0, 0.44), (0.56, 0.24, 0.08), c1, rot=(0, 0.2, 0))
                add_brick((0.44, 0, 0.44), (0.56, 0.24, 0.08), c1, rot=(0, -0.2, 0))
        elif arch == "marine":
            sc = 1.4 if feat == "big" else (0.75 if feat == "fish" else 1.0)
            add_brick((0, 0, 0.32), (0.38 * sc, 0.95 * sc, 0.32 * sc), c1, studs=True, sg=(2, 3))
            add_brick((0, 0, 0.18), (0.34 * sc, 0.85 * sc, 0.10 * sc), c2)
            add_brick((0, -0.58 * sc, 0.32), (0.48 * sc if feat == "big" else 0.08, 0.24 * sc, 0.08 if feat == "big" else 0.38 * sc), c1)
            if feat == "fin":
                add_slope((0, 0, 0.54 * sc), (0.10, 0.28, 0.24), c1)
        export_asset("animals", aid, label, manifest)

# =====================================================================
# 6. 악기 & 악세사리 20종 빌더
# =====================================================================
INSTRUMENTS = [
    ("grand_piano", "그랜드피아노", "piano", "black", "white"),
    ("acoustic_guitar", "통기타", "guitar", "nougat", "brown"),
    ("electric_guitar", "일렉기타", "guitar", "red", "white"),
    ("drum_set", "드럼세트", "drum", "red", "silver"),
    ("harmonica", "하모니카", "bar", "silver", "gold"),
    ("cymbals", "심벌즈", "cymbal", "gold", "silver"),
    ("violin", "바이올린", "guitar", "brown", "black"),
    ("cello", "첼로", "cello", "nougat", "dark_brown"),
    ("synthesizer", "신디사이저", "synth", "dark_grey", "white"),
    ("trumpet", "트럼펫", "horn", "gold", "yellow"),
    ("saxophone", "색소폰", "horn", "gold", "black"),
    ("flute", "플루트", "flute", "silver", "white"),
    ("clarinet", "클라리넷", "flute", "black", "silver"),
    ("harp", "하프", "harp", "gold", "cream"),
    ("ukulele", "우쿨렐레", "guitar", "tan", "brown"),
    ("bass_guitar", "베이스기타", "guitar", "blue", "white"),
    ("xylophone", "실로폰", "xylo", "red", "yellow"),
    ("tambourine", "탬버린", "tambourine", "nougat", "gold"),
    ("cajon", "카혼", "box", "nougat", "dark_brown"),
    ("stand_mic", "스탠드마이크", "mic", "black", "silver"),
]

def build_instruments(manifest):
    for iid, label, arch, c1, c2 in INSTRUMENTS:
        clear_scene()
        if arch == "piano":
            add_brick((0, 0, 0.62), (1.15, 1.25, 0.28), c1, studs=True, sg=(3, 3))
            add_brick((0, 0.64, 0.56), (1.05, 0.22, 0.10), c2)
            for lx, ly in [(-0.48, 0.50), (0.48, 0.50), (0, -0.50)]:
                add_cyl((lx, ly, 0.28), 0.06, 0.56, c1)
        elif arch == "synth":
            add_brick((0, 0, 0.68), (1.18, 0.42, 0.12), c1)
            add_brick((0, 0.08, 0.75), (1.06, 0.20, 0.04), c2)
            add_brick((-0.42, 0, 0.34), (0.08, 0.34, 0.68), "black")
            add_brick((0.42, 0, 0.34), (0.08, 0.34, 0.68), "black")
        elif arch in ("guitar", "cello"):
            sc = 1.35 if arch == "cello" else 1.0
            add_brick((0, 0, 0.28 * sc), (0.34 * sc, 0.12 * sc, 0.42 * sc), c1, studs=True, sg=(2, 1))
            add_brick((0, 0, 0.72 * sc), (0.09 * sc, 0.06 * sc, 0.52 * sc), c2)
            add_brick((0, 0, 1.02 * sc), (0.14 * sc, 0.06 * sc, 0.12 * sc), c2)
        elif arch == "drum":
            add_cyl((0, 0, 0.32), 0.30, 0.32, c1, rot=(math.pi / 2, 0, 0))
            add_cyl((-0.34, 0.14, 0.52), 0.16, 0.14, c1)
            add_cyl((0.34, 0.14, 0.52), 0.16, 0.14, c1)
            add_cyl((0.42, -0.10, 0.78), 0.22, 0.03, "gold", "metal")
            add_cyl((0.42, -0.10, 0.38), 0.03, 0.76, c2, "metal")
        elif arch == "cymbal":
            add_cyl((0, 0, 0.42), 0.03, 0.84, c2, "metal")
            add_cyl((0, 0, 0.85), 0.28, 0.03, c1, "metal")
            add_brick((0, 0, 0.04), (0.34, 0.34, 0.06), "black")
        elif arch == "bar":
            add_brick((0, 0, 0.10), (0.54, 0.16, 0.10), c1, "metal", studs=True, sg=(4, 1))
        elif arch == "horn":
            add_cyl((0, 0, 0.22), 0.04, 0.55, c1, "metal", rot=(math.pi / 2, 0, 0))
            add_cone((0, 0.34, 0.22), 0.14, 0.04, 0.18, c1, "metal", rot=(-math.pi / 2, 0, 0))
        elif arch == "flute":
            add_cyl((0, 0, 0.14), 0.035, 0.82, c1, "metal", rot=(0, math.pi / 2, 0))
        elif arch == "harp":
            add_brick((0, 0, 0.08), (0.28, 0.54, 0.12), c1)
            add_brick((0, 0.22, 0.58), (0.10, 0.10, 0.96), c1)
            add_brick((0, -0.10, 0.54), (0.08, 0.10, 0.86), c1, rot=(0.35, 0, 0))
            add_brick((0, 0.04, 0.98), (0.08, 0.54, 0.10), c1)
        elif arch == "xylo":
            cols = ["red", "orange", "yellow", "lime", "sky", "purple"]
            for idx, col in enumerate(cols):
                add_brick((-0.35 + idx * 0.14, 0, 0.18), (0.11, 0.46 - idx * 0.04, 0.06), col)
        elif arch == "tambourine":
            add_cyl((0, 0, 0.10), 0.24, 0.08, c1)
            for i in range(6):
                a = i * math.pi / 3
                add_cyl((math.cos(a)*0.24, math.sin(a)*0.24, 0.10), 0.04, 0.04, c2, "metal")
        elif arch == "box":
            add_brick((0, 0, 0.30), (0.42, 0.42, 0.58), c1, studs=True, sg=(2, 2))
            add_cyl((0, -0.21, 0.30), 0.10, 0.04, c2, rot=(math.pi / 2, 0, 0))
        elif arch == "mic":
            add_cyl((0, 0, 0.03), 0.18, 0.06, c1)
            add_cyl((0, 0, 0.55), 0.025, 1.04, c2, "metal")
            add_sphere((0, 0, 1.10), 0.07, c2, "metal")
        export_asset("instruments", iid, label, manifest)

# =====================================================================
# 실행 엔트리포인트
# =====================================================================
if __name__ == "__main__":
    manifest = {
        "vehicles": [],
        "plants": [],
        "trees": [],
        "crops": [],
        "animals": [],
        "instruments": []
    }
    print("🚀 LEGO 월드 126종 GLB 일괄 생성 시작...")
    build_vehicles(manifest)
    build_plants(manifest)
    build_trees(manifest)
    build_crops(manifest)
    build_animals(manifest)
    build_instruments(manifest)

    manifest_path = os.path.join(BASE_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    total = sum(len(v) for v in manifest.values())
    print(f"🎉 총 {total}종 LEGO GLB 추출 및 manifest.json 생성 완료! ({BASE_DIR})")