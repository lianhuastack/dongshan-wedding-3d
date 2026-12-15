import bpy
import bmesh
import math
from mathutils import Vector, Matrix

# ==============================================================================
# Dongshan Academy (东山书院) - North Main Ceremony Stage Hero GLB Builder v2
# Upgraded: Monumental sweeping calligraphic 11-13 strand woven bamboo ribbons
# with 3D ribbon twist, dense woven rattan cross-bindings, tapered tips,
# sculpted yellow silk-crepe aisle, beveled gold clouds, clay tiles & uplights.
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

def add_bevel(obj, width=0.012, segments=3):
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
    nx, nz = 68, 150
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
            y = base_y + (pow(s1, 1.7) * 0.068 + pow(s2, 1.9) * 0.036 + s3 * 0.012) * edge_soft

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
# 2. Monumental Calligraphic 3D Woven Bamboo Ribbons (大气飘逸书法感竹编)
# ------------------------------------------------------------------------------
def create_slat_profile():
    curve_data = bpy.data.curves.new("BambooSlatProfile", type='CURVE')
    curve_data.dimensions = '2D'
    spline = curve_data.splines.new('POLY')
    # Sleek thin split-bamboo slat (2.8cm wide x 0.65cm thick)
    pts = [
        (-0.014, -0.0032, 0, 1),
        ( 0.014, -0.0032, 0, 1),
        ( 0.016,  0.0000, 0, 1),
        ( 0.014,  0.0032, 0, 1),
        (-0.014,  0.0032, 0, 1),
        (-0.016,  0.0000, 0, 1),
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

def build_calligraphic_bamboo_ribbon(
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
    tie_count=10,
):
    pts = [to_bl(*p) for p in control_pts_three]
    up_ref = Vector((0, -0.25, 1.0)).normalized()
    # Smooth 3D curves (balanced resolution for crisp silhouettes & fast WebGL FPS)
    samples = 28

    def frame_at(t):
        p = catmull_rom(pts, t)
        p_next = catmull_rom(pts, min(1.0, t + 0.008))
        tan = (p_next - p)
        if tan.length < 1e-5:
            tan = Vector((1, 0, 0))
        else:
            tan.normalize()
        base_side = tan.cross(up_ref)
        if base_side.length < 0.05:
            base_side = tan.cross(Vector((0, 1, 0)))
        base_side.normalize()
        base_binorm = base_side.cross(tan).normalized()

        # Dynamic 3D calligraphic ribbon twist (makes the ribbon flow & turn in space!)
        ang = twist_phase + math.sin(t * math.pi * twist_turns) * 0.95
        ca, sa = math.cos(ang), math.sin(ang)
        side = base_side * ca + base_binorm * sa
        binorm = -base_side * sa + base_binorm * ca
        # Graceful flare: broader in sweeping belly, gently fanned at tips
        local_w = width * (0.62 + 0.48 * math.sin(t * math.pi) + 0.12 * math.cos(t * math.pi * 2.0))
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
            # Subtle organic woven undulation between adjacent bamboo strips
            wave = math.sin(t * math.pi * 6.0 + s * 0.9) * 0.014
            pos = p + side * (frac * local_w) + binorm * wave
            spline.points[i].co = (pos.x, pos.y, pos.z, 1.0)
        spline.use_endpoint_u = True

        obj = bpy.data.objects.new(f"{name}_s{s}", curve_data)
        col.objects.link(obj)
        obj.data.materials.append(mat)

    # Dense delicate woven rattan cross-bars & binding bands for close-up craft detail
    for idx in range(tie_count):
        t = 0.07 + (idx / max(1, tie_count - 1)) * 0.86
        p, tan, side, binorm, local_w = frame_at(t)

        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(local_w * 1.02, 0.022, 0.018), verts=bm.verts)
        mesh = bpy.data.meshes.new(f"{name}_tie{idx}")
        bm.to_mesh(mesh)
        bm.free()
        tie = bpy.data.objects.new(f"{name}_tie{idx}", mesh)
        col.objects.link(tie)
        rot_mat = Matrix((side, binorm, tan)).transposed().to_4x4()
        tie.matrix_world = Matrix.Translation(p) @ rot_mat
        tie.data.materials.append(tie_mat)
        add_bevel(tie, width=0.004, segments=2)

# ------------------------------------------------------------------------------
# 3. Beveled 3D Brushed Gold Cloud Plaques (倒角立体拉丝金云片)
# ------------------------------------------------------------------------------
def build_gold_cloud(name, loc_three, scale, rot_y, col, mat):
    curve_data = bpy.data.curves.new(name, type='CURVE')
    curve_data.dimensions = '2D'
    curve_data.fill_mode = 'BOTH'
    curve_data.extrude = 0.009
    curve_data.bevel_depth = 0.008
    curve_data.bevel_resolution = 4

    spline = curve_data.splines.new('BEZIER')
    pts = [
        ((-0.58, 0.02, 0), (-0.65, -0.25, 0), (-0.52, 0.34, 0)),
        (( 0.02, 0.54, 0), (-0.28,  0.60, 0), ( 0.30, 0.56, 0)),
        (( 0.62, 0.16, 0), ( 0.66,  0.42, 0), ( 0.65,-0.12, 0)),
        (( 0.12,-0.38, 0), ( 0.44, -0.35, 0), (-0.22,-0.46, 0)),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for i, (co, hl, hr) in enumerate(pts):
        bp = spline.bezier_points[i]
        bp.co = co
        bp.handle_left = hl
        bp.handle_right = hr
    spline.use_cyclic_u = True

    obj = bpy.data.objects.new(name, curve_data)
    col.objects.link(obj)
    obj.location = to_bl(*loc_three)
    obj.rotation_euler = (math.pi / 2, 0, rot_y)
    obj.scale = (scale, scale, scale)
    obj.data.materials.append(mat)
    return obj

# ------------------------------------------------------------------------------
# 4. Architectural North Stage Props: Curved Clay Tiles, River Pebbles, Uplights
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
            segs = 14
            r = 0.145
            length = 0.32
            verts_top = []
            verts_bot = []
            for s in range(segs + 1):
                a = 0.2 + (s / segs) * (math.pi - 0.4)
                x = math.cos(a) * r
                z = math.sin(a) * r
                verts_top.append(bm.verts.new((x, -length / 2, z)))
                verts_bot.append(bm.verts.new((x,  length / 2, z)))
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
            add_bevel(obj, width=0.004, segments=2)

        for p in range(12):
            ang = p * 2.39996 + idx
            dist = 0.09 + (p / 12.0) * 0.25
            bm = bmesh.new()
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.042)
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
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=20, radius1=0.068, radius2=0.056, depth=0.11)
        mesh = bpy.data.meshes.new(f"UplightBody_{idx}")
        bm.to_mesh(mesh)
        bm.free()
        body = bpy.data.objects.new(f"UplightBody_{idx}", mesh)
        col.objects.link(body)
        body.location = to_bl(lx, 0.055, lz)
        body.data.materials.append(metal_mat)
        add_bevel(body, width=0.006, segments=2)
        set_smooth(body)

        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.054, minor_radius=0.008, major_segments=24, minor_segments=10,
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

    # 2. MONUMENTAL SWEEPING CALLIGRAPHIC BAMBOO RIBBONS (6 layers, 11-13 slats, twisting in 3D!)
    slat_profile = create_slat_profile()

    # Hero Arch #1: Soars high above the roof eave (y=4.55!), loops gracefully down-right across the entire hall
    build_calligraphic_bamboo_ribbon(
        "BambooRibbon_HeroArch",
        [
            [2.45, 3.92, -4.45],
            [0.75, 4.52, -4.18],
            [-1.15, 4.22, -4.32],
            [-1.35, 3.25, -4.62],
            [0.35, 2.52, -5.05],
            [2.15, 2.38, -4.92],
            [3.85, 1.92, -4.65],
            [4.65, 1.45, -4.95],
        ],
        width=0.84, strands=13, twist_turns=1.4, twist_phase=0.25,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_profile, tie_count=12,
    )

    # Hero Counter-Arch #2: Graceful secondary ribbon intertwining & flaring wide to the far-right pillar
    build_calligraphic_bamboo_ribbon(
        "BambooRibbon_CounterArch",
        [
            [1.65, 4.18, -4.38],
            [-0.45, 4.02, -4.48],
            [-0.78, 3.12, -4.78],
            [0.85, 2.18, -5.22],
            [2.65, 1.88, -5.05],
            [4.15, 1.52, -4.78],
        ],
        width=0.68, strands=11, twist_turns=1.6, twist_phase=-0.35,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_profile, tie_count=10,
    )

    # Left Grand S-Wave #3: Sweeps broadly from far-left stage up & behind the floating centerpiece
    build_calligraphic_bamboo_ribbon(
        "BambooRibbon_LeftGrand",
        [
            [-4.15, 1.35, -4.58],
            [-3.35, 2.28, -4.78],
            [-1.95, 2.55, -5.02],
            [-0.45, 2.18, -5.24],
            [1.15, 1.88, -5.45],
            [2.55, 1.62, -5.32],
        ],
        width=0.72, strands=11, twist_turns=1.3, twist_phase=0.45,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_profile, tie_count=10,
    )

    # Left Lower Flowing Ribbon #4: Soft echoing wave below the main left S-curve
    build_calligraphic_bamboo_ribbon(
        "BambooRibbon_LeftEcho",
        [
            [-3.75, 1.05, -4.62],
            [-2.55, 1.85, -4.92],
            [-1.05, 1.78, -5.18],
            [0.65, 1.52, -5.42],
        ],
        width=0.48, strands=9, twist_turns=1.2, twist_phase=-0.2,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_profile, tie_count=8,
    )

    # Right Upper Whisper Ribbon #5: Light airy high arc framing the upper-right roof eave
    build_calligraphic_bamboo_ribbon(
        "BambooRibbon_RightCrest",
        [
            [0.25, 3.85, -4.42],
            [1.65, 3.22, -4.78],
            [3.15, 2.75, -4.85],
            [4.45, 2.28, -4.72],
        ],
        width=0.44, strands=8, twist_turns=1.1, twist_phase=0.5,
        col=col, mat=mat_bamboo, tie_mat=mat_rattan_tie, slat_profile=slat_profile, tie_count=7,
    )

    # 3. Beveled Gold Cloud Plaques
    build_gold_cloud("GoldCloud_Top", (0.18, 3.82, -4.32), 0.62, 0.14, col, mat_gold)
    build_gold_cloud("GoldCloud_CenterL", (-1.38, 2.28, -4.88), 0.52, 0.22, col, mat_gold)
    build_gold_cloud("GoldCloud_CenterR", (-0.36, 2.22, -4.94), 0.42, -0.18, col, mat_gold)
    build_gold_cloud("GoldCloud_Right", (1.82, 1.58, -4.92), 0.48, -0.24, col, mat_gold)
    build_gold_cloud("GoldCloud_Left", (-3.05, 1.72, -4.58), 0.50, 0.28, col, mat_gold)

    # 4. Aisle Clay Tiles, River Pebbles & Brass-Bezel Uplights
    build_aisle_props(col, mat_clay, mat_pebble, mat_metal, mat_brass)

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
        export_texcoords=True,
        export_normals=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print("EXPORTED UPGRADED MAIN STAGE GLB:", OUT_GLB)

if __name__ == "__main__":
    main()
