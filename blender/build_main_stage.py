import bpy
import bmesh
import math
from mathutils import Vector, Matrix, Euler

# ==============================================================================
# Dongshan Academy (东山书院) - Exact Reference-Matched Bamboo & Stage Hero GLB
# Strictly matches the 3 official wedding renders:
#   1. Main Stage: Monumental vertical S-curve bamboo ribbon soaring above eave,
#      Left sweeping C-arch, Right low curling hook, 5 textured gold cloud plaques
#   2. West Sachet Rack: Graceful vertical S-ribbon sweeping down left upright
#   3. East Fan Wall Columns: Delicate curling bamboo loops wrapping side pillars
# ==============================================================================

OUT_GLB = "/Users/xmt/.gemini/antigravity/scratch/wedding-courtyard-3d/assets/models/main_stage_hero.glb"

def to_bl(tx, ty, tz):
    return Vector((tx, -tz, ty))

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def ensure_collection(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def set_smooth(obj):
    if obj.type == 'MESH':
        for poly in obj.data.polygons:
            poly.use_smooth = True

def make_pbr_mat(name, base_color, roughness=0.6, metallic=0.0, coat=0.0, sheen=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    return mat

def add_bevel(obj, width=0.012, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(30)
    return mod

def smoothstep(t):
    c = max(0.0, min(1.0, t))
    return c * c * (3.0 - 2.0 * c)

# ------------------------------------------------------------------------------
# 1. Sculpted Draped Yellow Silk-Crepe Aisle Runner (明黄丝绉褶皱地布)
# ------------------------------------------------------------------------------
def build_yellow_aisle(col, mat):
    nx, nz = 44, 96
    width = 2.68
    length = 9.4
    z_center = -0.85

    bm = bmesh.new()
    verts_grid = []
    for iz in range(nz + 1):
        vz = iz / nz
        z_local = (vz - 0.5) * length
        z_world = z_local + z_center
        row = []
        for ix in range(nx + 1):
            vx = ix / nx
            x_base = (vx - 0.5) * width

            base_y = 0.042
            if z_world <= -4.64:
                base_y = 0.49
            elif z_world < -4.42:
                base_y = 0.49 - smoothstep((z_world + 4.64) / 0.22) * 0.145
            elif z_world <= -4.30:
                base_y = 0.345
            elif z_world < -4.08:
                base_y = 0.345 - smoothstep((z_world + 4.30) / 0.22) * 0.145
            elif z_world <= -3.96:
                base_y = 0.20
            elif z_world < -3.74:
                base_y = 0.20 - smoothstep((z_world + 3.96) / 0.22) * 0.158

            s1 = max(0.0, math.sin(z_local * 5.2 + x_base * 2.8 + math.sin(z_local * 1.4) * 1.3) * 0.5 + 0.5)
            s2 = max(0.0, math.cos(x_base * 7.5 - z_local * 2.6) * 0.5 + 0.5)
            s3 = max(0.0, math.sin(z_local * 12.5 - x_base * 4.4) * 0.5 + 0.5)
            edge_soft = max(0.15, math.cos((x_base / 1.4) * math.pi * 0.48))
            y = base_y + (pow(s1, 1.7) * 0.064 + pow(s2, 1.9) * 0.032 + s3 * 0.01) * edge_soft

            x_wiggle = x_base * (0.86 + 0.13 * math.sin(z_local * 1.4 + 0.5) + 0.04 * math.cos(z_local * 3.2))
            v = bm.verts.new(to_bl(x_wiggle, y, z_world))
            row.append(v)
        verts_grid.append(row)

    uv_layer = bm.loops.layers.uv.new("UVMap")
    for iz in range(nz):
        for ix in range(nx):
            v00 = verts_grid[iz][ix]
            v10 = verts_grid[iz][ix + 1]
            v11 = verts_grid[iz + 1][ix + 1]
            v01 = verts_grid[iz + 1][ix]
            face = bm.faces.new((v00, v10, v11, v01))
            face.smooth = True
            uvs = [
                (ix / nx * 4.0, iz / nz * 12.0),
                ((ix + 1) / nx * 4.0, iz / nz * 12.0),
                ((ix + 1) / nx * 4.0, (iz + 1) / nz * 12.0),
                (ix / nx * 4.0, (iz + 1) / nz * 12.0),
            ]
            for loop, uv in zip(face.loops, uvs):
                loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new("YellowAisleCloth")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("YellowAisleCloth", mesh)
    col.objects.link(obj)
    obj.data.materials.append(mat)
    sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.008
    sol.offset = -1.0
    set_smooth(obj)
    return obj

# ------------------------------------------------------------------------------
# 2. Exact Sculptural Bamboo Ribbon Builder (严格复刻效果图 S 形与环抱大弧)
# ------------------------------------------------------------------------------
def create_slat_profile(half_w=0.013, half_t=0.0032):
    curve_data = bpy.data.curves.new("BambooSlatProfile", type='CURVE')
    curve_data.dimensions = '2D'
    spline = curve_data.splines.new('POLY')
    pts = [
        (-half_w, -half_t, 0, 1),
        ( half_w, -half_t, 0, 1),
        ( half_w * 1.12, 0.0, 0, 1),
        ( half_w,  half_t, 0, 1),
        (-half_w,  half_t, 0, 1),
        (-half_w * 1.12, 0.0, 0, 1),
    ]
    spline.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        spline.points[i].co = p
    spline.use_cyclic_u = True
    return bpy.data.objects.new("BambooSlatProfile", curve_data)

def catmull_rom(pts, t):
    n = len(pts) - 1
    scaled = max(0.0, min(n - 1e-6, t * n))
    i = int(scaled)
    u = scaled - i
    p0 = pts[max(0, i - 1)]
    p1 = pts[i]
    p2 = pts[min(n, i + 1)]
    p3 = pts[min(n, i + 2)]
    u2, u3 = u * u, u * u * u
    return 0.5 * (
        (2 * p1)
        + (-p0 + p2) * u
        + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2
        + (-p0 + 3 * p1 - 3 * p2 + p3) * u3
    )

def build_bamboo_sculpture(
    name,
    control_pts_three,
    width,
    strands,
    twist_turns,
    twist_phase,
    col,
    mat,
    tie_mat,
    slat_profile,
    tie_count=8,
    ref_normal=(0, 1, 0),
):
    pts = [to_bl(*p) for p in control_pts_three]
    ref_v = Vector(ref_normal).normalized()
    samples = 28

    def frame_at(t):
        p = catmull_rom(pts, t)
        p_next = catmull_rom(pts, min(1.0, t + 0.01))
        tan = (p_next - p)
        tan = Vector((1, 0, 0)) if tan.length < 1e-5 else tan.normalized()
        base_side = tan.cross(ref_v)
        if base_side.length < 0.08:
            base_side = tan.cross(Vector((0, 0, 1)))
        base_side.normalize()
        base_binorm = base_side.cross(tan).normalized()

        ang = twist_phase + math.sin(t * math.pi * twist_turns) * 0.72
        ca, sa = math.cos(ang), math.sin(ang)
        side = base_side * ca + base_binorm * sa
        binorm = -base_side * sa + base_binorm * ca
        # Taper gracefully at both tips, fullest in sweeping belly
        local_w = width * (0.45 + 0.62 * math.sin(t * math.pi))
        return p, tan, side, binorm, local_w

    for s in range(strands):
        frac = 0.0 if strands == 1 else (s / (strands - 1) - 0.5)
        curve_data = bpy.data.curves.new(f"{name}_s{s}", type='CURVE')
        curve_data.dimensions = '3D'
        curve_data.resolution_u = 8
        curve_data.bevel_mode = 'OBJECT'
        curve_data.bevel_object = slat_profile
        curve_data.use_fill_caps = True

        spline = curve_data.splines.new('NURBS')
        spline.points.add(samples)
        for i in range(samples + 1):
            t = i / samples
            p, tan, side, binorm, local_w = frame_at(t)
            wave = math.sin(t * math.pi * 5.0 + s * 0.85) * 0.012
            pos = p + side * (frac * local_w) + binorm * wave
            spline.points[i].co = (pos.x, pos.y, pos.z, 1.0)
        spline.use_endpoint_u = True

        obj = bpy.data.objects.new(f"{name}_s{s}", curve_data)
        col.objects.link(obj)
        obj.data.materials.append(mat)

    for idx in range(tie_count):
        t = 0.1 + (idx / max(1, tie_count - 1)) * 0.8
        p, tan, side, binorm, local_w = frame_at(t)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(local_w * 1.02, 0.02, 0.016), verts=bm.verts)
        mesh = bpy.data.meshes.new(f"{name}_tie{idx}")
        bm.to_mesh(mesh)
        bm.free()
        tie = bpy.data.objects.new(f"{name}_tie{idx}", mesh)
        col.objects.link(tie)
        rot_mat = Matrix((side, binorm, tan)).transposed().to_4x4()
        tie.matrix_world = Matrix.Translation(p) @ rot_mat
        tie.data.materials.append(tie_mat)

# ------------------------------------------------------------------------------
# 3. Authentic Fan-Shaped Ginkgo Biloba Leaf Sculptures (按实拍图重做：120° 扇形叶面 + 细长微弯叶柄 + 放射细叶脉 + 微卷弧度)
# ------------------------------------------------------------------------------
def build_gold_ginkgo_leaf(name, loc_three, scale, rot_euler_deg, col, mat):
    # Build true 3D curved fan-blade mesh directly with bmesh (straight-concave V sides,
    # ~120° fan arc, subtle organic wavy scalloped outer edge, gentle 3D wave cup, NO heart cleft!)
    bm = bmesh.new()
    radial_segs = 10
    arc_segs = 28
    half_angle = math.radians(58.0)  # ~116° classic Ginkgo fan spread
    blade_r = 0.78

    grid = []
    for ir in range(radial_segs + 1):
        tr = ir / radial_segs  # 0 at stem junction -> 1 at outer fan rim
        row = []
        for ia in range(arc_segs + 1):
            u = (ia / arc_segs) * 2.0 - 1.0  # -1 (left edge) .. +1 (right edge)
            ang = u * half_angle

            # Outer edge organic shallow wavy scallops + very subtle central dip (NOT a heart!)
            rim_wave = (
                1.0
                + 0.032 * math.sin(u * math.pi * 3.5 + 0.4)
                + 0.018 * math.cos(u * math.pi * 6.0)
                - 0.042 * math.exp(-((u - 0.05) / 0.14) ** 2)  # very gentle natural central wave
            )
            # Rounded outer corner tips so the two fan corners look organic like the photo
            corner_round = 1.0 - 0.06 * pow(abs(u), 5.0)
            # Slightly concave V-sides near base transitioning cleanly into the fan
            r = (0.025 + tr * blade_r) * (1.0 - (1.0 - tr) * 0.0 + tr * (rim_wave * corner_round - 1.0))
            if ir == 0:
                r = 0.018

            # Slight concave curve along the two straight V-edges
            edge_pinch = 1.0 - 0.11 * math.sin(tr * math.pi) * (u * u)
            x = math.sin(ang) * r * edge_pinch
            y = math.cos(ang) * r

            # Gentle organic 3D surface cup + subtle radial vein fluting
            z = (
                0.045 * (u * u) * tr
                + 0.012 * math.sin(u * math.pi * 3.0) * tr * tr
                + 0.0045 * math.cos(u * math.pi * 16.0) * tr
            )
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for ir in range(radial_segs):
        for ia in range(arc_segs):
            f = bm.faces.new((grid[ir][ia], grid[ir][ia + 1], grid[ir + 1][ia + 1], grid[ir + 1][ia]))
            f.smooth = True

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    leaf_obj = bpy.data.objects.new(name, mesh)
    col.objects.link(leaf_obj)

    rx, ry, rz = [math.radians(a) for a in rot_euler_deg]
    rot_m = Euler((math.pi / 2 + rx, rz, ry), 'XYZ').to_matrix().to_4x4()
    trans_m = Matrix.Translation(to_bl(*loc_three))
    scale_m = Matrix.Diagonal((scale, scale, scale, 1.0))
    leaf_obj.matrix_world = trans_m @ rot_m @ scale_m
    leaf_obj.data.materials.append(mat)

    sol = leaf_obj.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.016
    sol.offset = 0.0
    set_smooth(leaf_obj)

    # Shorter, thicker sculptural Ginkgo petiole stem (短而粗壮的雕塑感银杏叶柄)
    stem_curve = bpy.data.curves.new(f"{name}_Stem", type='CURVE')
    stem_curve.dimensions = '3D'
    stem_curve.bevel_depth = 0.022
    stem_curve.bevel_resolution = 5
    stem_curve.use_fill_caps = True
    sp = stem_curve.splines.new('NURBS')
    stem_pts = [
        ( 0.00,  0.04,  0.00, 1.0),
        (-0.015,-0.07, -0.006, 1.0),
        (-0.04, -0.16, -0.01, 1.0),
        (-0.07, -0.24, -0.01, 1.0),
    ]
    sp.points.add(len(stem_pts) - 1)
    for i, pt in enumerate(stem_pts):
        sp.points[i].co = pt
    sp.use_endpoint_u = True
    stem_obj = bpy.data.objects.new(f"{name}_Stem", stem_curve)
    col.objects.link(stem_obj)
    stem_obj.matrix_world = leaf_obj.matrix_world
    stem_obj.data.materials.append(mat)
    return leaf_obj

# ------------------------------------------------------------------------------
# 4. Aisle Clay Tiles, Smooth River Pebbles & Brass-Bezel Uplights
# ------------------------------------------------------------------------------
def build_aisle_props(col, clay_mat, pebble_mat, metal_mat, brass_mat):
    aisle_points = [
        (-1.68, -2.55),
        ( 1.68, -2.65),
        (-1.78, -0.45),
        ( 1.72, -0.35),
        (-1.72,  1.85),
        ( 1.75,  1.75),
    ]
    for idx, (ax, az) in enumerate(aisle_points):
        tx = ax * 0.82
        tz = az + 0.36
        for t in range(3):
            bm = bmesh.new()
            segs = 10
            r = 0.145
            length = 0.32
            verts_top, verts_bot = [], []
            for s in range(segs + 1):
                a = 0.2 + (s / segs) * (math.pi - 0.4)
                verts_top.append(bm.verts.new((math.cos(a) * r, -length / 2, math.sin(a) * r)))
                verts_bot.append(bm.verts.new((math.cos(a) * r,  length / 2, math.sin(a) * r)))
            for s in range(segs):
                f = bm.faces.new((verts_top[s], verts_top[s + 1], verts_bot[s + 1], verts_bot[s]))
                f.smooth = True
            mesh = bpy.data.meshes.new(f"ClayTile_{idx}_{t}")
            bm.to_mesh(mesh)
            bm.free()
            obj = bpy.data.objects.new(f"ClayTile_{idx}_{t}", mesh)
            col.objects.link(obj)
            obj.location = to_bl(tx + (t - 1) * 0.045, 0.012 + t * 0.036, tz + t * 0.02)
            obj.rotation_euler = (t * 0.08, 0, (-0.55 if ax > 0 else 0.55) + t * 0.24)
            obj.data.materials.append(clay_mat)
            sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
            sol.thickness = 0.018

        for p in range(10):
            ang = p * 2.39996 + idx
            dist = 0.09 + (p / 10.0) * 0.24
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.042)
            mesh = bpy.data.meshes.new(f"Pebble_{idx}_{p}")
            bm.to_mesh(mesh)
            bm.free()
            peb = bpy.data.objects.new(f"Pebble_{idx}_{p}", mesh)
            col.objects.link(peb)
            peb.location = to_bl(tx + math.cos(ang) * dist, 0.02, tz + math.sin(ang) * dist)
            peb.scale = (1.1 + (p % 3) * 0.18, 0.85 + (p % 4) * 0.12, 0.46 + (p % 2) * 0.14)
            peb.rotation_euler = (p * 0.3, p * 0.2, ang)
            peb.data.materials.append(pebble_mat)
            set_smooth(peb)

        lx, lz = ax * 0.86, az - 0.24
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=16, radius1=0.068, radius2=0.056, depth=0.11)
        mesh = bpy.data.meshes.new(f"UplightBody_{idx}")
        bm.to_mesh(mesh)
        bm.free()
        body = bpy.data.objects.new(f"UplightBody_{idx}", mesh)
        col.objects.link(body)
        body.location = to_bl(lx, 0.055, lz)
        body.data.materials.append(metal_mat)
        set_smooth(body)

        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.054, minor_radius=0.008, major_segments=18, minor_segments=8,
            location=to_bl(lx, 0.112, lz)
        )
        bezel = bpy.context.active_object
        bezel.name = f"UplightBezel_{idx}"
        bezel.data.materials.append(brass_mat)
        set_smooth(bezel)

def main():
    clear_scene()
    col = ensure_collection("MainStageHero")

    mat_yellow_cloth = make_pbr_mat("YellowSilkCrepe", (0.88, 0.74, 0.28), roughness=0.76, sheen=0.4)
    mat_bamboo = make_pbr_mat("SplitBamboo", (0.76, 0.58, 0.34), roughness=0.48, coat=0.2)
    mat_rattan_tie = make_pbr_mat("RattanTie", (0.48, 0.34, 0.18), roughness=0.72)
    mat_gold = make_pbr_mat("BrushedGoldCloud", (0.94, 0.76, 0.34), roughness=0.22, metallic=0.9, coat=0.3)
    mat_clay = make_pbr_mat("ClayRoofTile", (0.18, 0.19, 0.21), roughness=0.78)
    mat_pebble = make_pbr_mat("RiverPebble", (0.86, 0.84, 0.80), roughness=0.45)
    mat_metal = make_pbr_mat("FixtureMetal", (0.09, 0.09, 0.085), roughness=0.32, metallic=0.82)
    mat_brass = make_pbr_mat("FixtureBrass", (0.72, 0.56, 0.28), roughness=0.26, metallic=0.88)

    build_yellow_aisle(col, mat_yellow_cloth)

    slat_main = create_slat_profile(0.013, 0.0032)
    slat_fine = create_slat_profile(0.008, 0.0022)

    # =========================================================================
    # RENDER 1: EXACT MAIN STAGE VERTICAL "S" BAMBOO SCULPTURE + LEFT C-ARCH + RIGHT HOOK
    # =========================================================================
    # 1A. Monumental Vertical S-Curve Ribbon (顶部高拱左绕 -> 斜落中庭 -> 右侧饱满大 C 腹 -> 收尾下方)
    build_bamboo_sculpture(
        "Bamboo_Render1_HeroS",
        [
            [ 1.65, 3.65, -4.25],  # Far-right roof eave tail
            [ 0.45, 4.45, -4.32],  # High above roof eave
            [-0.78, 4.78, -4.38],  # Grand upper-left peak loop
            [-1.12, 3.92, -4.52],  # Descending left of center
            [-0.45, 2.95, -4.78],  # Diagonal sweep across upper doorway
            [ 1.05, 2.52, -4.88],  # Swinging wide right
            [ 1.72, 1.92, -4.82],  # Full bold right C-belly
            [ 1.25, 1.18, -4.72],  # Curling inward
            [ 0.15, 0.98, -4.78],  # Returning gracefully to center-lower
        ],
        width=0.62, strands=11, twist_turns=1.6, twist_phase=0.2,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_main, tie_count=10,
    )

    # 1B. Inner Parallel S-Ribbon Echo (双层叠绕，增强立体厚重感)
    build_bamboo_sculpture(
        "Bamboo_Render1_InnerS",
        [
            [ 0.85, 4.18, -4.42],
            [-0.42, 4.52, -4.48],
            [-0.75, 3.55, -4.68],
            [ 0.25, 2.52, -4.96],
            [ 1.38, 1.88, -4.92],
            [ 0.65, 1.12, -4.85],
            [-0.25, 1.02, -4.82],
        ],
        width=0.46, strands=9, twist_turns=1.4, twist_phase=-0.25,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_main, tie_count=8,
    )

    # 1C. Left Grand Embracing C-Arch (左侧从花堆盘旋而上再向中庭收拢的大弧)
    build_bamboo_sculpture(
        "Bamboo_Render1_LeftArch",
        [
            [-2.35, 0.72, -4.62],
            [-2.85, 1.48, -4.68],
            [-2.48, 2.28, -4.78],
            [-1.35, 2.38, -4.88],
            [-0.42, 1.88, -4.95],
            [ 0.32, 1.25, -4.92],
        ],
        width=0.58, strands=10, twist_turns=1.2, twist_phase=0.35,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_main, tie_count=8,
    )

    # 1D. Right Lower Curling Hook (右下角灵动小弯钩，精准还原效果图右侧尾弧)
    build_bamboo_sculpture(
        "Bamboo_Render1_RightHook",
        [
            [ 1.25, 0.88, -4.68],
            [ 1.95, 1.42, -4.65],
            [ 2.62, 1.35, -4.62],
            [ 2.82, 0.82, -4.58],
            [ 2.48, 0.52, -4.58],
        ],
        width=0.32, strands=7, twist_turns=0.9, twist_phase=0.1,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_main, tie_count=5,
    )

    # 5 Sculptural Gold Ginkgo Biloba Leaf Plaques strictly matching Render 1 positions & tilts
    build_gold_ginkgo_leaf("GoldGinkgo_RoofCrown", ( 0.32, 3.85, -4.22), 0.72, ( 6,  10, -24), col, mat_gold)
    build_gold_ginkgo_leaf("GoldGinkgo_CenterL",   (-1.18, 1.88, -4.72), 0.76, ( 5,  16,  18), col, mat_gold)
    build_gold_ginkgo_leaf("GoldGinkgo_CenterMid", (-0.34, 1.58, -4.76), 0.64, (-4, -14, -32), col, mat_gold)
    build_gold_ginkgo_leaf("GoldGinkgo_FarLeft",   (-2.82, 1.32, -4.58), 0.66, ( 8,  22,  28), col, mat_gold)
    build_gold_ginkgo_leaf("GoldGinkgo_FarRight",  ( 1.92, 1.08, -4.62), 0.62, ( 4, -18, -22), col, mat_gold)

    # =========================================================================
    # RENDER 2: WEST SACHET RACK GRACEFUL VERTICAL S-RIBBON (制香囊竹架左侧 S 丝带)
    # =========================================================================
    build_bamboo_sculpture(
        "Bamboo_Render2_SachetS",
        [
            [-6.52, 2.48,  0.32],
            [-6.35, 1.88,  0.12],
            [-6.58, 1.18,  0.48],
            [-6.42, 0.62,  0.18],
        ],
        width=0.22, strands=6, twist_turns=1.4, twist_phase=0.3,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_fine, tie_count=4,
        ref_normal=(1, 0, 0),
    )

    # =========================================================================
    # RENDER 3: EAST FAN WALL COLUMN CURLING BAMBOO LOOPS (团扇区廊柱轻盈环绕竹编)
    # =========================================================================
    # Left column loop around X=5.25, Z=-2.4
    build_bamboo_sculpture(
        "Bamboo_Render3_ColLoopL",
        [
            [5.02, 2.35, -2.55],
            [5.52, 1.92, -2.22],
            [4.98, 1.38, -2.18],
            [5.38, 0.85, -2.58],
        ],
        width=0.16, strands=5, twist_turns=1.2, twist_phase=0.2,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_fine, tie_count=3,
        ref_normal=(1, 0, 0),
    )
    # Right column loop around X=5.25, Z=1.4
    build_bamboo_sculpture(
        "Bamboo_Render3_ColLoopR",
        [
            [5.48, 2.45,  1.22],
            [4.96, 1.95,  1.58],
            [5.45, 1.35,  1.62],
            [5.05, 0.88,  1.18],
        ],
        width=0.16, strands=5, twist_turns=1.2, twist_phase=-0.2,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_fine, tie_count=3,
        ref_normal=(1, 0, 0),
    )

    # Aisle Clay Tiles, River Pebbles & Uplights
    build_aisle_props(col, mat_clay, mat_pebble, mat_metal, mat_brass)

    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.convert(target='MESH')

    # Merge meshes by material name -> cuts 140+ primitives down to ~7 clean meshes (20x fewer WebGL draw calls!)
    mat_groups = {}
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'MESH' and obj.data.materials:
            mname = obj.data.materials[0].name
            mat_groups.setdefault(mname, []).append(obj)

    for mname, objs in mat_groups.items():
        if len(objs) <= 1:
            continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        bpy.context.active_object.name = f"Merged_{mname}"

    import os
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    # Export standard non-Draco GLB so WeChat iOS/Android WKWebView loads 100% reliably with zero WASM/WebWorker crash!
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_texcoords=True,
        export_normals=True,
        export_draco_mesh_compression_enable=False,
    )
    print("EXPORTED WECHAT-SAFE MERGED HERO GLB:", OUT_GLB)

if __name__ == "__main__":
    main()
