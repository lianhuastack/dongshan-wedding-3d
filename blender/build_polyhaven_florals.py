import bpy
import os
import math
from mathutils import Vector

# ==============================================================================
# Poly Haven CC0 3D Scanned Botanical Recolorer & Wedding Bouquet Assembler
# Imports flower_gazania, flower_ursinia, and fern_02 -> tints petals toward
# tangerine-orange / saffron-gold wedding palette -> exports 2 distinct GLBs
# ==============================================================================

BASE = "/Users/xmt/.gemini/antigravity/scratch/wedding-courtyard-3d/blender/polyhaven"
OUT_DIR = "/Users/xmt/.gemini/antigravity/scratch/wedding-courtyard-3d/assets/models"

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def append_blend_objects(blend_path, prefix):
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        data_to.objects = list(data_from.objects)
    objs = []
    for obj in data_to.objects:
        if obj is not None and obj.type == 'MESH':
            obj.name = f"{prefix}_{obj.name}"
            bpy.context.scene.collection.objects.link(obj)
            objs.append(obj)
    return objs

def tint_material_warm(mat, tint_rgb=(1.0, 0.72, 0.35), mix_fac=0.45):
    if not mat or not mat.use_nodes:
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        return
    base_inp = bsdf.inputs["Base Color"]
    if base_inp.is_linked:
        src_socket = base_inp.links[0].from_socket
        nt.links.remove(base_inp.links[0])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = mix_fac
        mix.inputs["B"].default_value = (*tint_rgb, 1.0)
        nt.links.new(src_socket, mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], base_inp)
    else:
        c = base_inp.default_value
        base_inp.default_value = (
            c[0] * (1 - mix_fac) + c[0] * tint_rgb[0] * mix_fac,
            c[1] * (1 - mix_fac) + c[1] * tint_rgb[1] * mix_fac,
            c[2] * (1 - mix_fac) + c[2] * tint_rgb[2] * mix_fac,
            1.0,
        )

def normalize_and_place(objs, target_height, loc_xyz, rot_z=0.0):
    if not objs:
        return
    # Compute combined bounding box
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, wc.x)
            min_v.y = min(min_v.y, wc.y)
            min_v.z = min(min_v.z, wc.z)
            max_v.x = max(max_v.x, wc.x)
            max_v.y = max(max_v.y, wc.y)
            max_v.z = max(max_v.z, wc.z)
    h = max(0.05, max_v.z - min_v.z)
    scale = target_height / h
    cx = (min_v.x + max_v.x) * 0.5
    cy = (min_v.y + max_v.y) * 0.5
    cz = min_v.z

    parent = bpy.data.objects.new(f"Cluster_{objs[0].name}", None)
    bpy.context.scene.collection.objects.link(parent)
    for o in objs:
        o.location.x -= cx
        o.location.y -= cy
        o.location.z -= cz
        o.parent = parent
    parent.scale = (scale, scale, scale)
    parent.rotation_euler = (0, 0, rot_z)
    parent.location = Vector(loc_xyz)
    return parent

def build_bouquet(out_name, gazania_tint, ursinia_tint, seed_rot=0.0):
    clear_scene()

    # 1. Lush fern base (2 rotated copies for full 360 volume)
    ferns1 = append_blend_objects(os.path.join(BASE, "fern_02/fern_02.blend"), "fernA")
    normalize_and_place(ferns1, 0.52, (0.0, 0.0, 0.0), rot_z=seed_rot)

    ferns2 = append_blend_objects(os.path.join(BASE, "fern_02/fern_02.blend"), "fernB")
    normalize_and_place(ferns2, 0.46, (0.08, -0.06, 0.0), rot_z=seed_rot + 2.1)

    # 2. Tangerine-orange recolored Gazania flowers (3 clusters)
    for i, (ox, oy, h, rz) in enumerate([
        (-0.14, 0.08, 0.46, 0.4 + seed_rot),
        ( 0.16, 0.06, 0.44, 2.2 + seed_rot),
        ( 0.02,-0.14, 0.48, 4.1 + seed_rot),
    ]):
        g_objs = append_blend_objects(os.path.join(BASE, "flower_gazania/flower_gazania.blend"), f"gaz{i}")
        for o in g_objs:
            for slot in o.material_slots:
                if slot.material and "leaf" not in slot.material.name.lower() and "stem" not in slot.material.name.lower():
                    tint_material_warm(slot.material, gazania_tint, 0.55)
        normalize_and_place(g_objs, h, (ox, oy, 0.02), rot_z=rz)

    # 3. Golden-saffron recolored Ursinia flowers (2 clusters)
    for i, (ox, oy, h, rz) in enumerate([
        (-0.08, -0.06, 0.50, 1.2 + seed_rot),
        ( 0.12,  0.10, 0.45, 3.6 + seed_rot),
    ]):
        u_objs = append_blend_objects(os.path.join(BASE, "flower_ursinia/flower_ursinia.blend"), f"urs{i}")
        for o in u_objs:
            for slot in o.material_slots:
                if slot.material and "leaf" not in slot.material.name.lower() and "stem" not in slot.material.name.lower():
                    tint_material_warm(slot.material, ursinia_tint, 0.45)
        normalize_and_place(u_objs, h, (ox, oy, 0.03), rot_z=rz)

    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_image_format='JPEG',
        export_jpeg_quality=82,
    )
    print(f"EXPORTED {out_name}: {os.path.getsize(out_path)//1024} KB")

def main():
    # Bouquet A: Rich Tangerine-Orange & Warm Gold
    build_bouquet("polyhaven_floral_a.glb", gazania_tint=(1.0, 0.52, 0.14), ursinia_tint=(1.0, 0.78, 0.24), seed_rot=0.0)
    # Bouquet B: Golden Saffron & Apricot-Peach
    build_bouquet("polyhaven_floral_b.glb", gazania_tint=(1.0, 0.72, 0.22), ursinia_tint=(1.0, 0.56, 0.18), seed_rot=1.55)

if __name__ == "__main__":
    main()
