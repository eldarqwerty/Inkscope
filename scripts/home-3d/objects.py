"""Renders the objects next to the three costly clauses on the home page.

  pip install bpy==5.3.1 pillow   (Python 3.13, no Blender window needed)
  python scripts/home-3d/objects.py [OUT_DIR] [--draft] [--only=keys|clock|coins]

The page is the wall behind each object, so a picture holds the object and the shadow it casts on
the page. Parts that move on the page (the hands of the clock, every coin) are separate.
"""
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector
from PIL import Image, ImageFilter
import numpy as np

args = [a for a in sys.argv[1:] if not a.startswith('--')]
draft = '--draft' in sys.argv
out = Path(args[0] if args else Path(__file__).parents[2] / 'src/assets/home').resolve()
out.mkdir(parents=True, exist_ok=True)
WALL = 0.42


def material(name, color, rough, metal=0.0, coat=0.0, brushed=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    b = mat.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if brushed:  # fine scratches, so that a flat face does not reflect one even tone
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        coord, place, noise, bump = (nodes.new(f'ShaderNode{t}') for t in ('TexCoord', 'Mapping', 'TexNoise', 'Bump'))
        place.inputs['Scale'].default_value = (2.2, 1.2, 1.2)
        noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 1.6, 1
        bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 1, brushed
        links.new(coord.outputs['Object'], place.inputs['Vector'])
        links.new(place.outputs[0], noise.inputs['Vector'])
        links.new(noise.outputs[0], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], b.inputs['Normal'])
    return mat


def start(width, height, scale, tilt=0.0, look=(0, 0, 0)):
    """An empty scene: a wall that only catches shadows, soft light from the upper left."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24 if draft else 64
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 50 if draft else 80
    scene.world = bpy.data.worlds.new('w')
    scene.world.use_nodes = True
    nodes, links = scene.world.node_tree.nodes, scene.world.node_tree.links
    back, coord, split, ramp = nodes['Background'], nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    # A bright ceiling, a dark band at eye level: metal needs both to look like metal.
    stops = ((0.0, 0.5), (0.4, 0.3), (0.5, 0.42), (0.56, 0.95), (1.0, 1.15))
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for e, (at, v) in zip(ramp.color_ramp.elements, stops):
        e.position, e.color = at, (v, v * 0.985, v * 0.96, 1)
    half = nodes.new('ShaderNodeMath')
    half.operation, half.inputs[1].default_value, half.inputs[2].default_value = 'MULTIPLY_ADD', 0.5, 0.5
    links.new(coord.outputs['Generated'], split.inputs[0])
    links.new(split.outputs['Z'], half.inputs[0])
    links.new(half.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], back.inputs[0])
    back.inputs[1].default_value = 0.6
    cam = bpy.data.cameras.new('cam')
    cam.type, cam.ortho_scale = 'ORTHO', scale
    camera = bpy.data.objects.new('cam', cam)
    d = 12
    camera.location = Vector(look) + Vector((0, -d * math.cos(tilt), d * math.sin(tilt)))
    camera.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for loc, size, power, color in (((-3.2, -4.2, 4.6), 2.2, 430, (1, 0.97, 0.92)), ((4.5, -3.5, 1.0), 3.0, 90, (0.9, 0.95, 1)), ((-1.0, -5, -3.0), 3.0, 50, (1, 1, 1))):
        light = bpy.data.lights.new('l', 'AREA')
        light.size, light.energy, light.color = size, power, color
        o = bpy.data.objects.new('l', light)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        scene.collection.objects.link(o)
    return scene


def wall():
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, WALL, 0), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.name = 'wall'
    bpy.context.object.is_shadow_catcher = True


def done(obj, mat, smooth=True, bevel=0.0):
    obj.data.materials.append(mat)
    if bevel:
        m = obj.modifiers.new('b', 'BEVEL')
        m.width, m.segments, m.limit_method = bevel, 4, 'ANGLE'
    if smooth and obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True
        obj.modifiers.new('w', 'WEIGHTED_NORMAL')
    return obj


def box(mat, size, at, turn=0.0, bevel=0.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, turn, 0))
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False)
    return done(o, mat, bevel=bevel)


def drum(mat, radius, depth, at, bevel=0.01, axis='Y', sides=128):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=at, vertices=sides, rotation=(math.pi / 2 if axis == 'Y' else 0, 0, 0))
    return done(bpy.context.object, mat, bevel=bevel)


def ring(mat, major, minor, at, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=128, minor_segments=24, location=at, rotation=rot)
    return done(bpy.context.object, mat)


def plate(mat, outline, holes, thick, bevel):
    """A flat shape with holes, standing in the plane of the wall."""
    c = bpy.data.curves.new('p', 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = '2D', 'BOTH', thick / 2 - bevel, bevel, 4
    for pts in (outline, *holes):
        s = c.splines.new('POLY')
        s.points.add(len(pts) - 1)
        for p, (x, y) in zip(s.points, pts):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    o = bpy.data.objects.new('p', c)
    o.data.materials.append(mat)
    bpy.context.collection.objects.link(o)
    return o


def arc(cx, cy, r, a, b, n=48):
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def shot(scene, path):
    scene.render.filepath = str(path)
    scene.render.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True)
    image = Image.open(path).convert('RGBA')
    image.load()
    path.unlink()
    return image


def render(scene, name, width, quality=84):
    walls = [o for o in scene.objects if o.name == 'wall']
    for o in walls:
        o.hide_render = True
    image = shot(scene, out / f'{name}.png')
    if walls:
        # The shadow alone: without the haze of the room, warm like the page, gone before the edge.
        # It is soft, so a small picture of it is enough.
        walls[0].hide_render = False
        scene.render.resolution_percentage, scene.cycles.samples = 35, 48
        for o in scene.objects:
            if o.name != 'wall':
                o.visible_camera = False
        a = np.asarray(shot(scene, out / f'{name}.png'))[..., 3].astype(float) / 255
        a = np.clip((a - 0.13) / 0.87, 0, 1) * 0.62
        h, w = a.shape
        y, x = np.mgrid[0:h, 0:w]
        edge = np.minimum(np.minimum(x, w - 1 - x) / (0.13 * w), np.minimum(y + 0.05 * h, h - 1 - y) / (0.1 * h)).clip(0, 1)
        a *= edge * edge * (3 - 2 * edge)
        shade = np.zeros((h, w, 4), np.uint8)
        shade[..., :3] = (52, 42, 24)
        shade[..., 3] = (a * 255).round()
        shade = Image.fromarray(shade, 'RGBA').filter(ImageFilter.GaussianBlur(w / 160)).resize(image.size, Image.BICUBIC)
        image = Image.alpha_composite(shade, image)
    image = image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)
    image.save(out / f'{name}.webp', quality=quality, alpha_quality=80, method=6)


def metals():
    return material('gold', (1.0, 0.57, 0.07), 0.24, 1, brushed=0.05), material('steel', (0.7, 0.71, 0.74), 0.24, 1, brushed=0.05), material('black', (0.006, 0.0065, 0.008), 0.32, 0, 0.35)


def key(mat, dark, teeth, tip):
    """A door key hanging from the origin; the hole is at the top of the bow."""
    r, cy, half = 0.36, -0.24, 0.1
    a = math.degrees(math.asin(half / r))
    left = [(-half, y) for y in (tip + 0.1,)]
    right = [(half, cy - 0.5)]
    y = cy - 0.55
    for depth in teeth:
        right += [(half, y), (half - depth, y - 0.05), (half - depth, y - 0.08), (half, y - 0.13)]
        y -= 0.13
    body = arc(0, cy, r, -90 + a, 270 - a) + left + [(-0.03, tip), (0.03, tip), (half, tip + 0.09)] + right[::-1]
    o = plate(mat, body, [arc(0, -0.075, 0.095, 0, 360)[:-1]], 0.075, 0.014)
    slot = box(dark, (0.028, 0.012, cy - 0.42 - tip - 0.12), (-0.035, -0.036, (cy - 0.42 + tip + 0.12) / 2), bevel=0)
    slot.parent = o
    trim = ring(mat, 0.265, 0.014, (0, -0.036, cy))
    # Curves lie flat: stand the plate up, facing the camera.
    holder = bpy.data.objects.new('h', None)
    bpy.context.collection.objects.link(holder)
    o.rotation_euler = (math.pi / 2, 0, 0)
    slot.parent = trim.parent = holder
    o.parent = holder
    return holder


def keys():
    scene = start(1100, 1500, 3.0, look=(0.06, 0, -1.36))
    wall()
    gold, steel, black = metals()
    dark = material('slot', (0.08, 0.08, 0.09), 0.4, 1)
    yellow = material('yellow', (1.0, 0.56, 0.04), 0.42, 0, 0.3)
    ring(steel, 0.36, 0.026, (0, 0, -0.36))
    ring(steel, 0.36, 0.026, (0.012, 0.045, -0.365))
    for mat, x, y, turn, teeth, tip in ((steel, 0.17, 0.12, -17, (0.05, 0.085, 0.03, 0.07), -1.62), (gold, 0.0, -0.07, 5, (0.08, 0.03, 0.075, 0.05), -1.7)):
        k = key(mat, dark, teeth, tip)
        z = -0.36 - math.sqrt(0.36 ** 2 - x ** 2)
        k.location = (x, y, z + 0.05)
        k.rotation_euler = (0, math.radians(turn), math.radians(8 if x else -7))
    # The tag, on its own loop
    w, h, c = 0.24, 0.98, 0.12
    tag = [*arc(w - c, -c, c, 0, 90, 12), *arc(-w + c, -c, c, 90, 180, 12), *arc(-w + c, -h + c, c, 180, 270, 12), *arc(w - c, -h + c, c, 270, 360, 12)]
    t = plate(yellow, tag, [arc(0, -0.13, 0.06, 0, 360)[:-1]], 0.07, 0.022)
    turn = math.radians(24)
    t.rotation_euler = (math.pi / 2, turn, 0)
    t.location = (-0.27, -0.02, -0.72)
    ring(steel, 0.1, 0.016, (-0.275, -0.02, -0.72), (math.pi / 2, 0, 0.9))
    render(scene, 'keys', 640)


def clock():
    scene = start(1300, 1500, 3.2, look=(0.1, 0, 0.22))
    wall()
    gold, steel, black = metals()
    face = material('face', (0.93, 0.9, 0.82), 0.6)
    ink = material('ink', (0.012, 0.013, 0.016), 0.5)
    drum(black, 1.0, 0.46, (0, 0, 0), 0.05)
    ring(black, 0.94, 0.075, (0, -0.24, 0))
    drum(face, 0.9, 0.02, (0, -0.232, 0), 0)
    for i in range(60):
        a = math.radians(6 * i)
        big = i % 5 == 0
        r = 0.74 if big else 0.79
        size = (0.045 if big else 0.012, 0.008, 0.16 if big else 0.05)
        box(ink, size, (r * math.sin(a), -0.244, r * math.cos(a)), a, 0)
    for side in (-1, 1):
        a = math.radians(33 * side)
        d = Vector((math.sin(a), 0, math.cos(a)))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.36, segments=96, ring_count=48, location=d * 1.06)
        bell = bpy.context.object
        bell.scale = (1, 0.92, 0.72)
        bell.rotation_euler = (0, a, 0)
        done(bell, gold)
        cut = bell.modifiers.new('c', 'BOOLEAN')
        bpy.ops.mesh.primitive_cube_add(size=2, location=d * 0.12, rotation=(0, a, 0))
        cutter = bpy.context.object
        cutter.hide_render = True
        cut.object, cut.operation = cutter, 'DIFFERENCE'
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=d * 1.33)
        done(bpy.context.object, black)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.4, location=d * 1.05, rotation=(0, a, 0))
        done(bpy.context.object, steel)
        foot = math.radians(180 - 34 * side)
        f = Vector((math.sin(foot), 0, math.cos(foot)))
        bpy.ops.mesh.primitive_cone_add(radius1=0.055, radius2=0.1, depth=0.42, vertices=64, location=f * 1.13, rotation=(0, foot + math.pi, 0))
        done(bpy.context.object, black, bevel=0.02)
    box(steel, (0.04, 0.04, 0.42), (0, 0, 1.1), bevel=0.01)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=0.24, vertices=48, location=(0, 0, 1.33), rotation=(0, math.pi / 2, 0))
    done(bpy.context.object, steel, bevel=0.02)
    render(scene, 'clock', 640)


def coin(mat, z=0.0, x=0.0):
    r, t, n = 0.9, 0.2, 110
    pts = [(math.cos(2 * math.pi * i / (n * 4)) * (r if i % 4 < 2 else r - 0.018), math.sin(2 * math.pi * i / (n * 4)) * (r if i % 4 < 2 else r - 0.018)) for i in range(n * 4)]
    edge = plate(mat, pts, [arc(0, 0, 0.76, 0, 360, 128)[:-1]], t, 0.02)
    edge.location = (x, 0, z)
    drum(mat, 0.8, t - 0.07, (x, 0, z), 0, axis='Z')
    for size, y in (((0.72, 0.12), 0.45), ((0.72, 0.12), 0.21), ((0.14, 0.72), -0.21)):
        box(mat, (*size, 0.05), (x, y, z + t / 2 - 0.02), bevel=0.014)


def coins():
    tilt = math.radians(27)
    scene = start(1000, 640, 2.0, tilt)
    coin(material('coin', (1.0, 0.6, 0.09), 0.32, 1, brushed=0.012))
    render(scene, 'coin', 400, 88)


only = [a[7:] for a in sys.argv if a.startswith('--only=')]
for make in (keys, clock, coins):
    if not only or make.__name__ in only:
        make()
