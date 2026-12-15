import bpy
import bmesh
import math
from mathutils import Vector

# ==============================================================================
# Champagne-Gold Bamboo-Joint Chiavari Wedding Chair (香槟金金属竹节椅)
# Modeled in Blender 5.3.1 -> exported as Y-up glTF 2.0 (.glb)
# Dimensions: Seat 0.40m x 0.40m at Y=0.45m, Total Back Height 0.92m
# ==============================================================================

OUT_GLB = "/Users/xmt/.gemini/antigravity/scratch/wedding-courtyard-3d/assets/models/chiavari_chair.glb"

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def set_smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True

def make_mat(name, color, metallic=0.82, roughness=0.28, coat=0.15):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return mat

def add_bamboo_rod(bm, p0, p1, radius=0.011, node_spacing=0.125, segs=12):
    """Creates a slender metallic rod with carved Chiavari bamboo-joint rings along p0->p1"""
    v0 = Vector(p0)
    v1 = Vector(p1)
    vec = v1 - v0
    length = vec.length
    if length < 1e-4:
        return
    z_axis = vec.normalized()
    ref = Vector((1, 0, 0)) if abs(z_axis.x) < 0.9 else Vector((0, 1, 0))
    x_axis = z_axis.cross(ref).normalized()
    y_axis = z_axis.cross(x_axis).normalized()

    # Build profile points along length with subtle bulging rings at bamboo joints
    steps = max(8, int(length / 0.022))
    rings = []
    for i in range(steps + 1):
        t = i / steps
        d = t * length
        # Subtle node ring bulge every node_spacing (avoiding very ends)
        r = radius
        if 0.04 < d < length - 0.04:
            mod = (d % node_spacing)
            dist_to_node = min(mod, node_spacing - mod)
            if dist_to_node < 0.012:
                bulge = math.cos((dist_to_node / 0.012) * math.pi * 0.5)
                r = radius * (1.0 + 0.28 * bulge)
        center = v0 + z_axis * d
        ring = []
        for s in range(segs):
            a = (s / segs) * math.pi * 2.0
            pt = center + (x_axis * math.cos(a) + y_axis * math.sin(a)) * r
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    for i in range(steps):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.smooth = True

    # Cap ends
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

def main():
    clear_scene()
    col = bpy.context.scene.collection

    mat_frame = make_mat("ChiavariGoldMetal", (0.72, 0.53, 0.28), metallic=0.84, roughness=0.28, coat=0.2)
    mat_seat = make_mat("ChiavariSeatPad", (0.68, 0.49, 0.25), metallic=0.35, roughness=0.45, coat=0.1)

    # Note: In Blender Z-up, +Y is back, -Y is front (so after export_yup, chair faces +Z / -Z cleanly)
    # Let's make chair face -Y in Blender -> +Z in Three.js (forward)
    seat_h = 0.45
    back_h = 0.92
    w_front = 0.39
    w_back = 0.36
    depth = 0.39

    bm = bmesh.new()

    # 1. Front Legs (slight outward splay at bottom)
    fl_bot = (-w_front / 2 - 0.012, -depth / 2 - 0.01, 0.0)
    fl_top = (-w_front / 2,         -depth / 2,        seat_h)
    fr_bot = ( w_front / 2 + 0.012, -depth / 2 - 0.01, 0.0)
    fr_top = ( w_front / 2,         -depth / 2,        seat_h)
    add_bamboo_rod(bm, fl_bot, fl_top, radius=0.0125, node_spacing=0.13)
    add_bamboo_rod(bm, fr_bot, fr_top, radius=0.0125, node_spacing=0.13)

    # 2. Rear Legs + Continuous Tall Back Stiles (subtle backward recline above seat)
    bl_bot  = (-w_back / 2 - 0.01,  depth / 2 + 0.018, 0.0)
    bl_seat = (-w_back / 2,         depth / 2,         seat_h)
    bl_top  = (-w_back / 2,         depth / 2 + 0.048, back_h)

    br_bot  = ( w_back / 2 + 0.01,  depth / 2 + 0.018, 0.0)
    br_seat = ( w_back / 2,         depth / 2,         seat_h)
    br_top  = ( w_back / 2,         depth / 2 + 0.048, back_h)

    add_bamboo_rod(bm, bl_bot, bl_seat, radius=0.0125, node_spacing=0.13)
    add_bamboo_rod(bm, bl_seat, bl_top, radius=0.012,  node_spacing=0.115)
    add_bamboo_rod(bm, br_bot, br_seat, radius=0.0125, node_spacing=0.13)
    add_bamboo_rod(bm, br_seat, br_top, radius=0.012,  node_spacing=0.115)

    # Small turned finial caps atop the 2 back stiles
    for top_pt in (bl_top, br_top):
        add_bamboo_rod(bm, top_pt, (top_pt[0], top_pt[1] + 0.002, top_pt[2] + 0.022), radius=0.013, node_spacing=0.05)

    # 3. Seat Perimeter Apron Frame
    add_bamboo_rod(bm, fl_top, fr_top, radius=0.011, node_spacing=0.14)
    add_bamboo_rod(bm, bl_seat, br_seat, radius=0.011, node_spacing=0.14)
    add_bamboo_rod(bm, fl_top, bl_seat, radius=0.011, node_spacing=0.14)
    add_bamboo_rod(bm, fr_top, br_seat, radius=0.011, node_spacing=0.14)

    # 4. Lower Leg Cross-Stretchers (signature Chiavari structural rungs)
    for t_h in (0.34, 0.66):
        p_fl = Vector(fl_bot).lerp(Vector(fl_top), t_h)
        p_fr = Vector(fr_bot).lerp(Vector(fr_top), t_h)
        p_bl = Vector(bl_bot).lerp(Vector(bl_seat), t_h)
        p_br = Vector(br_bot).lerp(Vector(br_seat), t_h)
        # Side rungs (both heights)
        add_bamboo_rod(bm, p_fl, p_bl, radius=0.0085, node_spacing=0.11)
        add_bamboo_rod(bm, p_fr, p_br, radius=0.0085, node_spacing=0.11)
        if t_h < 0.5:
            # Front & back lower rungs
            add_bamboo_rod(bm, p_fl, p_fr, radius=0.0085, node_spacing=0.12)
            add_bamboo_rod(bm, p_bl, p_br, radius=0.0085, node_spacing=0.12)

    # 5. Backrest Horizontal Rails (3 rails: top crest, upper-mid, lower-mid) + 4 Vertical Bamboo Spindles
    def back_pt(x, t):
        # t in [0..1] from seat to top of backrest
        y = depth / 2 + t * 0.048
        z = seat_h + t * (back_h - seat_h)
        return (x, y, z)

    for rail_t in (0.30, 0.62, 0.94):
        add_bamboo_rod(bm, back_pt(-w_back / 2, rail_t), back_pt(w_back / 2, rail_t), radius=0.0095, node_spacing=0.11)

    # 4 iconic vertical bamboo-joint spindles between lower-mid rail and top crest rail
    for s in range(4):
        sx = -w_back * 0.33 + (s / 3.0) * (w_back * 0.66)
        add_bamboo_rod(bm, back_pt(sx, 0.30), back_pt(sx, 0.94), radius=0.0072, node_spacing=0.085)

    frame_mesh = bpy.data.meshes.new("ChiavariFrame")
    bm.to_mesh(frame_mesh)
    bm.free()
    frame_obj = bpy.data.objects.new("ChiavariFrame", frame_mesh)
    col.objects.link(frame_obj)
    frame_obj.data.materials.append(mat_frame)
    set_smooth(frame_obj)

    # 6. Beveled Rounded-Square Seat Cushion / Pan (坐垫)
    bm_s = bmesh.new()
    bmesh.ops.create_cube(bm_s, size=1.0)
    bmesh.ops.scale(bm_s, vec=(w_front - 0.018, depth - 0.018, 0.028), verts=bm_s.verts)
    seat_mesh = bpy.data.meshes.new("ChiavariSeat")
    bm_s.to_mesh(seat_mesh)
    bm_s.free()
    seat_obj = bpy.data.objects.new("ChiavariSeat", seat_mesh)
    col.objects.link(seat_obj)
    seat_obj.location = (0, 0, seat_h + 0.012)
    seat_obj.data.materials.append(mat_seat)
    bev = seat_obj.modifiers.new("Bevel", 'BEVEL')
    bev.width = 0.012
    bev.segments = 3
    set_smooth(seat_obj)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.convert(target='MESH')

    import os
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_normals=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print("EXPORTED CHIAVARI CHAIR GLB:", OUT_GLB)

if __name__ == "__main__":
    main()
