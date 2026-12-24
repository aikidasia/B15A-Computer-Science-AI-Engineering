import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

OUTPUT_DIR = "/workspace/assets/models"
os.makedirs(OUTPUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_polymer_material(name="PolymerMat"):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    vcol = nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"

    bsdf.inputs["Roughness"].default_value = 0.35
    bsdf.inputs["Metallic"].default_value = 0.08
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.55

    links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def finalize_mesh(obj, mat, bevel_width=0.03):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # Apply transforms
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Add subtle bevel for sleek machined/printed edges
    if bevel_width > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel_width
        bev.segments = 2
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(30)
        bpy.ops.object.modifier_apply(modifier="Bevel")

    # Clean up degenerate geometry from boolean/bevel and recalculate normals
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.003)
    bpy.ops.mesh.dissolve_degenerate(threshold=0.002)
    bpy.ops.mesh.quads_convert_to_tris(quad_method="BEAUTY", ngon_method="BEAUTY")
    bpy.ops.mesh.dissolve_degenerate(threshold=0.002)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    # Smart UV unwrap
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Center X/Y and ground min_z = 0
    mesh = obj.data
    verts = [v.co for v in mesh.vertices]
    min_x = min(v.x for v in verts)
    max_x = max(v.x for v in verts)
    min_y = min(v.y for v in verts)
    max_y = max(v.y for v in verts)
    min_z = min(v.z for v in verts)
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5

    for v in mesh.vertices:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z

    # Bake subtle ambient occlusion / cavity shading into vertex color Col
    mesh.update()
    if not mesh.color_attributes:
        color_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    else:
        color_attr = mesh.color_attributes[0]

    # Compute height-based & normal-based engineering tint for crisp silhouette shading
    max_z = max(v.co.z for v in mesh.vertices) or 1.0
    for poly in mesh.polygons:
        n = poly.normal
        # Subtle cavity/slope shading in cool light cyan-grey polymer
        shade = 0.78 + 0.14 * max(0.0, n.z) + 0.08 * abs(n.x)
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index]
            h_grad = 0.90 + 0.10 * (v.co.z / max_z)
            s = min(1.0, shade * h_grad)
            color_attr.data[loop_idx].color = (0.28 * s, 0.76 * s, 0.94 * s, 1.0)

    obj.data.materials.clear()
    obj.data.materials.append(mat)
    mesh.update()


def boolean_cut(target, cutter):
    mod = target.modifiers.new("BoolCut", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier="BoolCut")
    bpy.data.objects.remove(cutter, do_unlink=True)


def boolean_union(target, other):
    mod = target.modifiers.new("BoolUnion", "BOOLEAN")
    mod.operation = "UNION"
    mod.object = other
    mod.solver = "EXACT"
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier="BoolUnion")
    bpy.data.objects.remove(other, do_unlink=True)


def add_box(name, size, loc):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return obj


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    return obj


def build_bracket():
    """Challenge 1: Structural L-Bracket with gusset rib and bolt holes.
    In default upright orientation (0 deg pitch), the top horizontal arm overhangs
    steeply (90 deg overhang!) and vertical stress pulls across horizontal layers.
    Tilting pitch by ~45 deg turns both arms to 45 deg (self-supporting!) and
    aligns layers diagonally across the corner joint.
    """
    clear_scene()
    mat = create_polymer_material("BracketPolymer")

    # Vertical back plate (along Z) and top horizontal flange (along Y) forming an inverted-L overhang
    # Back vertical spine: width X=1.2, thickness Y=0.32, height Z=1.8
    spine = add_box("Spine", (1.2, 0.32, 1.8), (0.0, -0.74, 0.9))
    # Top horizontal arm sticking out in +Y: width X=1.2, length Y=1.8, thickness Z=0.32
    arm = add_box("Arm", (1.2, 1.8, 0.32), (0.0, 0.0, 1.64))
    boolean_union(spine, arm)

    # Diagonal reinforcing gusset rib inside the L-corner
    bm = bmesh.new()
    v1 = bm.verts.new((-0.14, -0.58, 1.48))
    v2 = bm.verts.new((0.14, -0.58, 1.48))
    v3 = bm.verts.new((0.14, 0.45, 1.48))
    v4 = bm.verts.new((-0.14, 0.45, 1.48))
    v5 = bm.verts.new((-0.14, -0.58, 0.45))
    v6 = bm.verts.new((0.14, -0.58, 0.45))
    bm.faces.new((v1, v2, v3, v4))
    bm.faces.new((v1, v5, v6, v2))
    bm.faces.new((v4, v3, v6, v5))
    bm.faces.new((v1, v4, v5))
    bm.faces.new((v2, v6, v3))
    gusset_mesh = bpy.data.meshes.new("GussetMesh")
    bm.to_mesh(gusset_mesh)
    bm.free()
    gusset = bpy.data.objects.new("Gusset", gusset_mesh)
    bpy.context.collection.objects.link(gusset)
    boolean_union(spine, gusset)

    # Bolt holes on vertical plate (2 holes)
    for x_off in (-0.34, 0.34):
        hole = add_cyl("HoleBack", 0.12, 0.8, (x_off, -0.74, 0.45), rot=(math.radians(90), 0, 0))
        boolean_cut(spine, hole)

    # Bolt holes on horizontal arm (2 holes)
    for x_off in (-0.34, 0.34):
        hole = add_cyl("HoleTop", 0.12, 0.8, (x_off, 0.58, 1.64), rot=(0, 0, 0))
        boolean_cut(spine, hole)

    spine.name = "LBracket"
    finalize_mesh(spine, mat, bevel_width=0.025)

    out_path = os.path.join(OUTPUT_DIR, "bracket.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print("Exported:", out_path)


def build_cantilever():
    """Challenge 2: Tapered Cantilever Truss Arm with mounting flange and load ring."""
    clear_scene()
    mat = create_polymer_material("CantileverPolymer")

    # Main beam along X: length 2.6, width 0.56, height 0.72
    beam = add_box("Beam", (2.5, 0.56, 0.68), (0.0, 0.0, 0.34))

    # Mounting base flange at -X end
    flange = add_box("Flange", (0.38, 1.15, 0.96), (-1.15, 0.0, 0.48))
    boolean_union(beam, flange)

    # Load ring boss at +X end
    boss = add_cyl("Boss", 0.38, 0.56, (1.25, 0.0, 0.34), rot=(math.radians(90), 0, 0), verts=28)
    boolean_union(beam, boss)

    # Center hole in load boss
    boss_hole = add_cyl("BossHole", 0.18, 0.9, (1.25, 0.0, 0.34), rot=(math.radians(90), 0, 0), verts=24)
    boolean_cut(beam, boss_hole)

    # Weight-saving truss cutouts along the beam
    for x_pos in (-0.45, 0.15, 0.70):
        cut = add_box("TrussCut", (0.36, 0.9, 0.32), (x_pos, 0.0, 0.34))
        boolean_cut(beam, cut)

    # Flange mounting holes
    for y_off in (-0.38, 0.38):
        fh = add_cyl("FlangeHole", 0.10, 0.8, (-1.15, y_off, 0.68), rot=(0, math.radians(90), 0))
        boolean_cut(beam, fh)

    beam.name = "CantileverArm"
    finalize_mesh(beam, mat, bevel_width=0.022)

    out_path = os.path.join(OUTPUT_DIR, "cantilever.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print("Exported:", out_path)


def build_bridge_housing():
    """Challenge 3: Thermal Sensor Bridge Housing — wide U-arch enclosure with cooling fins."""
    clear_scene()
    mat = create_polymer_material("HousingPolymer")

    # Outer shell block: width X=2.2, depth Y=1.3, height Z=1.15
    body = add_box("HousingBody", (2.2, 1.3, 1.15), (0.0, 0.0, 0.575))

    # Arch bridge cutout underneath (creating two wide feet and a spanning roof)
    arch = add_box("ArchCut", (1.42, 1.6, 0.74), (0.0, 0.0, 0.37))
    boolean_cut(body, arch)

    # Top sensor recess pocket
    pocket = add_box("TopPocket", (1.1, 0.72, 0.22), (0.0, 0.0, 1.08))
    boolean_cut(body, pocket)

    # Side mounting ears at base (prone to thermal corner curling!)
    left_ear = add_box("LeftEar", (0.35, 1.3, 0.24), (-1.22, 0.0, 0.12))
    right_ear = add_box("RightEar", (0.35, 1.3, 0.24), (1.22, 0.0, 0.12))
    boolean_union(body, left_ear)
    boolean_union(body, right_ear)

    # Ear bolt holes
    for x_pos in (-1.24, 1.24):
        for y_pos in (-0.38, 0.38):
            eh = add_cyl("EarHole", 0.09, 0.6, (x_pos, y_pos, 0.12))
            boolean_cut(body, eh)

    # Cooling vents on sides
    for y_pos in (-0.32, 0.0, 0.32):
        vent = add_box("Vent", (2.5, 0.12, 0.18), (0.0, y_pos, 0.86))
        boolean_cut(body, vent)

    body.name = "BridgeHousing"
    finalize_mesh(body, mat, bevel_width=0.02)

    out_path = os.path.join(OUTPUT_DIR, "bridge_housing.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print("Exported:", out_path)


if __name__ == "__main__":
    build_bracket()
    build_cantilever()
    build_bridge_housing()
