"""Renders the objects of the home page: three next to the costly clauses, a pen over the last page.

  pip install bpy==5.3.1 pillow   (Python 3.13, no Blender window needed)
  python scripts/home-3d/objects.py [OUT_DIR] [--draft] [--only=keys|clock|coins|pen]

The page is the wall behind each object, so a picture holds the object and the shadow it casts on
the page. Parts that move on the page (the hands of the clock, every coin) are separate.
"""
import math
import sys
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view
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


def render(scene, name, width, quality=84, apart=False):
    """One picture of the object on its shadow, or with apart=True two: the page can lift the object."""
    walls = [o for o in scene.objects if o.name == 'wall']
    for o in walls:
        o.hide_render = True
    image = shot(scene, out / f'{name}.png')
    if walls:
        # The shadow alone: without the haze of the room, warm like the page, gone before the edge.
        # It is soft, so a small picture of it is enough.
        walls[0].hide_render = False
        if apart:  # one small lamp, so that the shadow has a side and a shape
            next(o for o in scene.objects if o.type == 'LIGHT').data.size = 1.1
            scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.25
            for lamp in [o for o in scene.objects if o.type == 'LIGHT'][1:]:
                lamp.hide_render = True
        scene.render.resolution_percentage, scene.cycles.samples = 35, 48
        for o in scene.objects:
            if o.name != 'wall':
                o.visible_camera = False
        a = np.asarray(shot(scene, out / f'{name}.png'))[..., 3].astype(float) / 255
        a = np.clip((a - 0.13) / 0.87, 0, 1) * (0.78 if apart else 0.62)
        h, w = a.shape
        y, x = np.mgrid[0:h, 0:w]
        edge = np.minimum(np.minimum(x, w - 1 - x) / (0.13 * w), np.minimum(y + 0.05 * h, h - 1 - y) / (0.1 * h)).clip(0, 1)
        a *= edge * edge * (3 - 2 * edge)
        shade = np.zeros((h, w, 4), np.uint8)
        shade[..., :3] = (6, 6, 8) if apart else (52, 42, 24)  # the pen shadow has the colour of the footer, unseen beside the sheet
        shade[..., 3] = (a * 255).round()
        shade = Image.fromarray(shade, 'RGBA').filter(ImageFilter.GaussianBlur(w / 160)).resize(image.size, Image.BICUBIC)
        if apart:
            shade.resize((width // 2, round(width / 2 * shade.height / shade.width)), Image.LANCZOS).save(out / f'{name}-shadow.webp', quality=70, alpha_quality=80, method=6)
        else:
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


def floor(z):
    """The clock and the coins stand on the page instead of leaning on it."""
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, z))
    bpy.context.object.name = 'wall'
    bpy.context.object.is_shadow_catcher = True


def numeral(mat, text, x, z, y, size):
    c = bpy.data.curves.new('n', 'FONT')
    c.body, c.size, c.align_x, c.align_y, c.extrude = text, size, 'CENTER', 'CENTER', 0.003
    c.offset = 0.004
    o = bpy.data.objects.new('n', c)
    o.data.materials.append(mat)
    o.location, o.rotation_euler = (x, y, z), (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)


def clock():
    tilt, turn, front = math.radians(14), math.radians(-27), -0.34
    scene = start(1500, 1300, 3.7, tilt, look=(0.3, 0, 0.16))
    floor(-1.03)
    gold, steel, black = metals()
    face = material('face', (0.7, 0.665, 0.58), 0.5)
    ink = material('ink', (0.012, 0.013, 0.016), 0.5)
    before = set(scene.objects)
    # A deep body, a metal rim that stands out of it, a dial sunk behind the rim
    drum(black, 1.0, 0.68, (0, 0, 0), 0.09)
    rim = plate(steel, arc(0, 0, 0.965, 0, 360, 160)[:-1], [arc(0, 0, 0.925, 0, 360, 160)[:-1]], 0.22, 0.05)
    rim.location, rim.rotation_euler = (0, front - 0.06, 0), (math.pi / 2, 0, 0)
    drum(face, 0.9, 0.02, (0, front, 0), 0)
    for i in range(60):
        a, big = math.radians(6 * i), i % 5 == 0
        r = 0.8 if big else 0.81
        box(ink, (0.026 if big else 0.01, 0.008, 0.09 if big else 0.045), (r * math.sin(a), front - 0.012, r * math.cos(a)), a, 0)
    for i in range(1, 13):
        a = math.radians(30 * i)
        numeral(ink, str(i), 0.62 * math.sin(a), 0.62 * math.cos(a), front - 0.012, 0.21)
    for side in (-1, 1):
        a = math.radians(33 * side)
        d = Vector((math.sin(a), 0, math.cos(a)))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.38, segments=96, ring_count=48, location=d * 1.1)
        bell = bpy.context.object
        bell.scale = (1, 1, 0.76)
        bell.rotation_euler = (0, a, 0)
        done(bell, gold)
        cut = bell.modifiers.new('c', 'BOOLEAN')
        bpy.ops.mesh.primitive_cube_add(size=2, location=d * 0.14, rotation=(0, a, 0))
        cutter = bpy.context.object
        cutter.hide_render = True
        cut.object, cut.operation = cutter, 'DIFFERENCE'
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=d * 1.4)
        done(bpy.context.object, steel)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=0.4, location=d * 1.08, rotation=(0, a, 0))
        done(bpy.context.object, steel)
        foot = math.radians(180 - 40 * side)
        f = Vector((math.sin(foot), -0.14, math.cos(foot)))
        bpy.ops.mesh.primitive_cone_add(radius1=0.06, radius2=0.11, depth=0.42, vertices=64, location=f * 1.13, rotation=(0, foot + math.pi, 0))
        done(bpy.context.object, steel, bevel=0.02)
    box(steel, (0.045, 0.045, 0.46), (0, 0, 1.12), bevel=0.01)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.26, vertices=48, location=(0, 0, 1.36), rotation=(0, math.pi / 2, 0))
    done(bpy.context.object, steel, bevel=0.02)
    body = bpy.data.objects.new('body', None)
    scene.collection.objects.link(body)
    for o in set(scene.objects) - before - {body}:
        o.parent = body
    body.rotation_euler = (0, 0, turn)
    # The hands are drawn on the page, so the page needs to know where the dial is.
    bpy.context.view_layer.update()
    place = lambda x, z: world_to_camera_view(scene, scene.camera, body.matrix_world @ Vector((x, front - 0.05, z)))
    o, x, z = place(0, 0), place(1, 0), place(0, 1)
    print('DIAL centre %.4f %.4f' % (o.x, 1 - o.y), 'across', [round(v, 4) for v in (x.x - o.x, o.y - x.y)], 'up', [round(v, 4) for v in (z.x - o.x, o.y - z.y)])
    render(scene, 'clock', 720)


def coin(mat, x, y, z, turn):
    r, t, n = 0.9, 0.17, 120
    before = set(bpy.context.scene.objects)
    pts = [(math.cos(2 * math.pi * i / (n * 4)) * (r if i % 4 < 2 else r - 0.012), math.sin(2 * math.pi * i / (n * 4)) * (r if i % 4 < 2 else r - 0.012)) for i in range(n * 4)]
    plate(mat, pts, [arc(0, 0, 0.8, 0, 360, 128)[:-1]], t, 0.022)
    drum(mat, 0.82, t - 0.07, (0, 0, 0), 0, axis='Z')
    ring(mat, 0.7, 0.012, (0, 0, t / 2 - 0.035), (0, 0, 0))
    for size, at in (((0.62, 0.11), 0.38), ((0.62, 0.11), 0.17), ((0.13, 0.62), -0.19)):
        box(mat, (*size, 0.06), (0, at, t / 2 - 0.03), bevel=0.018)
    holder = bpy.data.objects.new('coin', None)
    bpy.context.collection.objects.link(holder)
    parts = set(bpy.context.scene.objects) - before - {holder}
    for o in parts:
        o.parent = holder
    holder.location, holder.rotation_euler = (x, y, z), (0, 0, turn)
    return parts


def coins():
    """Every coin is a layer: the coin itself and the shade it throws on the coins below."""
    thick, lies = 0.17, ((0, 0, 0.1), (0.07, 0.02, -0.5), (-0.04, -0.03, 0.4), (0.05, 0.04, -0.2), (-0.09, 0, 0.7), (0.03, -0.04, -0.4), (0.0, 0.02, 0.12))
    scene = start(1100, 1000, 2.75, math.radians(27), look=(0.16, 0, 0.42))
    floor(-thick / 2)
    ground = bpy.data.objects['wall']
    mat = material('coin', (0.93, 0.58, 0.16), 0.3, 1, brushed=0.02)
    stack = [coin(mat, x, y, i * thick, a) for i, (x, y, a) in enumerate(lies)]
    # Without the page under them the lower coins would be lit from below.
    ground.is_shadow_catcher = False
    ground.visible_camera = False
    ground.data.materials.append(material('page', (0.9, 0.88, 0.84), 0.9))
    last = None
    for i, parts in enumerate(stack):
        for j, others in enumerate(stack):
            for o in others:
                o.hide_render = j > i
        full = np.asarray(shot(scene, out / 'coin.png')).astype(float)
        for j, others in enumerate(stack):
            for o in others:
                o.hide_render = j != i
        layer = full.copy()
        mask = np.asarray(shot(scene, out / 'coin.png'))[..., 3:].astype(float) / 255
        if last is not None:
            tone = lambda a: a[..., :3].sum(-1, keepdims=True) + 1
            shade = np.clip(1 - tone(full) / tone(last) - 0.03, 0, 0.9) * (last[..., 3:] > 250)
            shade = np.asarray(Image.fromarray((shade[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)[..., None] / 255
            alpha = mask + shade * (1 - mask)
            layer[..., :3] = (full[..., :3] * mask + np.array((40, 22, 4)) * shade * (1 - mask)) / np.maximum(alpha, 1e-3)
            layer[..., 3:] = alpha * 255
        last = full
        image = Image.fromarray(layer.clip(0, 255).astype(np.uint8), 'RGBA')
        image.resize((560, round(560 * image.height / image.width)), Image.LANCZOS).save(out / f'coin-{i}.webp', quality=86, method=6)
    for others in stack:
        for o in others:
            o.hide_render, o.visible_camera = False, False
    ground.is_shadow_catcher = ground.visible_camera = True
    render(scene, 'coins-shadow', 280)


def lathe(mat, profile, sides=128):
    """A turned part around the Z axis. A profile is a list of (height, radius); smooth, with crisp steps."""
    verts = [(r * math.cos(2 * math.pi * i / sides), r * math.sin(2 * math.pi * i / sides), z) for z, r in profile for i in range(sides)]
    faces = [(k * sides + i, k * sides + (i + 1) % sides, (k + 1) * sides + (i + 1) % sides, (k + 1) * sides + i) for k in range(len(profile) - 1) for i in range(sides)]
    faces += [tuple(range(sides))[::-1], tuple(range((len(profile) - 1) * sides, len(profile) * sides))]
    mesh = bpy.data.meshes.new('lathe')
    mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new('lathe', mesh)
    bpy.context.collection.objects.link(o)
    return done(o, mat, bevel=0.012)


def curve(points, n=14):
    """Smooth heights and radii between a few given ones."""
    pts = [points[0], *points, points[-1]]
    path = []
    for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:]):
        for i in range(n):
            t = i / n
            path.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)))
    return [*path, points[-1]]


def nib(mat, dark):
    """A curved gold leaf: the point at the origin, the slit and the breather hole face the viewer."""
    long, rows, cols, thick = 1.3, 80, 40, 0.022
    half = lambda t: 0.012 + 0.29 * math.sin(min(t / 0.72, 1) * math.pi / 2) ** 1.55 - 0.05 * max(0, (t - 0.72) / 0.28) ** 2
    bend = lambda t: 0.31 + 0.12 * (1 - t)
    def at(t, v, lift=0.0):
        r = bend(t)
        a = v * half(t) / r
        return ((r + lift) * math.sin(a), -(r + lift) * math.cos(a) + r - 0.24 * t ** 0.8, long * t)
    verts = [at(i / rows, 2 * j / cols - 1) for i in range(rows + 1) for j in range(cols + 1)]
    faces = [(i * (cols + 1) + j, i * (cols + 1) + j + 1, (i + 1) * (cols + 1) + j + 1, (i + 1) * (cols + 1) + j) for i in range(rows) for j in range(cols)]
    mesh = bpy.data.meshes.new('nib')
    mesh.from_pydata(verts, [], faces)
    leaf = bpy.data.objects.new('nib', mesh)
    bpy.context.collection.objects.link(leaf)
    done(leaf, mat)
    solid = leaf.modifiers.new('s', 'SOLIDIFY')
    solid.thickness, solid.offset = thick, 0
    def patch(points):
        m = bpy.data.meshes.new('ink')
        m.from_pydata(points, [], [tuple(range(len(points)))])
        o = bpy.data.objects.new('ink', m)
        o.data.materials.append(dark)
        bpy.context.collection.objects.link(o)
    lift, hole = thick / 2 + 0.003, 0.56
    for i in range(40):  # the slit follows the leaf
        a, b = 0.02 + (hole - 0.02) * i / 40, 0.02 + (hole - 0.02) * (i + 1) / 40
        w = lambda t: 0.0075 / half(t)
        patch([at(a, -w(a), lift), at(a, w(a), lift), at(b, w(b), lift), at(b, -w(b), lift)])
    patch([at(hole + 0.05 * math.sin(k * math.pi / 16) / long, 0.05 * math.cos(k * math.pi / 16) / half(hole), lift) for k in range(32)])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.024, location=(0, 0, 0.008))
    done(bpy.context.object, mat)
    # The feed under the leaf
    bpy.ops.mesh.primitive_cone_add(radius1=0.03, radius2=0.2, depth=1.05, vertices=64, location=(0, 0.13, 0.86), rotation=(-0.02, 0, 0))
    done(bpy.context.object, dark)


def pen():
    """A fountain pen held just above the page, its point at the lower left."""
    scene = start(1500, 900, 7.4, look=(3.05, 0, 1.45))
    wall()
    gold, steel, black = metals()
    lacquer = material('lacquer', (0.008, 0.0085, 0.011), 0.16, 0, 1.0)
    before = set(scene.objects)
    nib(gold, black)
    lathe(lacquer, curve([(1.1, 0.28), (1.2, 0.305), (1.6, 0.32), (2.15, 0.36)]))
    lathe(gold, [(2.13, 0.375), (2.15, 0.395), (2.23, 0.395), (2.25, 0.375)])
    lathe(lacquer, curve([(2.24, 0.41), (2.9, 0.45), (4.2, 0.45), (5.6, 0.385), (6.35, 0.33)]))
    lathe(gold, [(2.42, 0.42), (2.44, 0.446), (2.47, 0.446), (2.49, 0.42)])
    lathe(gold, [(6.33, 0.335), (6.35, 0.352), (6.43, 0.352), (6.45, 0.335)])
    lathe(gold, curve([(6.44, 0.3), (6.56, 0.29), (6.68, 0.2), (6.73, 0.03)]))
    body = bpy.data.objects.new('pen', None)
    scene.collection.objects.link(body)
    for o in set(scene.objects) - before - {body}:
        o.parent = body
    # The far end comes towards the viewer; the point stays close to the page.
    from mathutils import Matrix
    body.matrix_world = Matrix.Translation((0, WALL - 0.12, 0)) @ Matrix.Rotation(math.radians(62), 4, 'Y') @ Matrix.Rotation(math.radians(13), 4, 'X') @ Matrix.Rotation(math.radians(-14), 4, 'Z') @ Matrix.Diagonal((0.82, 0.82, 1, 1))
    bpy.context.view_layer.update()
    p = world_to_camera_view(scene, scene.camera, body.matrix_world @ Vector((0, 0, 0)))
    print('POINT %.4f %.4f' % (p.x, 1 - p.y))
    render(scene, 'pen', 900, apart=True)


only = [a[7:] for a in sys.argv if a.startswith('--only=')]
for make in (keys, clock, coins, pen):
    if not only or make.__name__ in only:
        make()
