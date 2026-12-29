"""Builds the stack of contracts for the home page in Blender.

  pip install bpy==5.3.1          (Python 3.13, no Blender window needed)
  python scripts/hero-3d/stack.py                 the model and its shadow, into src/assets/hero
  python scripts/hero-3d/stack.py --still DIR     a finished picture, to judge the look

The light is calculated here, once, and stored in the model as vertex colours, so a phone only
has to draw it. The model has no text: the page lays real HTML on the top sheet.
"""
import json
import math
import random
import struct
import sys
from pathlib import Path
import bpy
import bmesh  # part of Blender, there only after bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

still = '--still' in sys.argv
out = Path(sys.argv[sys.argv.index('--still') + 1] if still else Path(__file__).parents[2] / 'src/assets/hero').resolve()
out.mkdir(parents=True, exist_ok=True)
random.seed(7)

W, H = 2.1, 2.62            # sheet
SHEETS, THICK, GAP = 26, 0.0085, 0.0055
SIZE = (1200, 1200)         # twice the size on the page

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def paper(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = 0.86
    bsdf.inputs['Specular IOR Level'].default_value = 0.22
    # Fibres: fine grain and a slow unevenness, both barely visible.
    coord = nodes.new('ShaderNodeTexCoord')
    fine, slow, mix, bump = (nodes.new(t) for t in ('ShaderNodeTexNoise', 'ShaderNodeTexNoise', 'ShaderNodeMath', 'ShaderNodeBump'))
    fine.inputs['Scale'].default_value, fine.inputs['Detail'].default_value = 150, 5
    slow.inputs['Scale'].default_value, slow.inputs['Detail'].default_value = 7, 2
    mix.operation = 'MULTIPLY_ADD'
    mix.inputs[1].default_value = 0.35
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.4, 0.008
    links.new(coord.outputs['Object'], fine.inputs['Vector'])
    links.new(coord.outputs['Object'], slow.inputs['Vector'])
    links.new(fine.outputs[0], mix.inputs[0])
    links.new(slow.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def sheet(name, z, mat, turn=0.0, shift=(0, 0), curl=0.0, cells=(36, 44)):
    """One sheet: a grid that is bent a little, with real thickness."""
    nx, ny = cells
    verts, faces = [], []
    wave = random.uniform(0, 6)
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = W * (i / nx - 0.5), H * (j / ny - 0.5)
            # The lower left corner lifts. The rest, where the text lies, stays flat.
            corner = max(0.0, 0.72 - ((x + W / 2) + (y + H / 2)) / math.sqrt(2))
            lift = curl * corner ** 2 + (0.0018 * math.sin(2.1 * x + wave) if not curl else 0)
            verts.append((x, y, lift))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.shade_smooth()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (shift[0], shift[1], z)
    obj.rotation_euler[2] = math.radians(turn)
    solid = obj.modifiers.new('thickness', 'SOLIDIFY')
    solid.thickness, solid.offset, solid.use_even_offset = THICK, -1, True
    # Paper is cut, so the rim keeps a hard edge.
    obj.modifiers.new('cut edge', 'EDGE_SPLIT').split_angle = math.radians(35)
    scene.collection.objects.link(obj)
    return obj


white = paper('paper', (0.955, 0.945, 0.915))
bright = paper('paper-top', (0.975, 0.97, 0.955))
yellow = paper('paper-yellow', (1.0, 0.72, 0.235))

z = THICK
for n in range(SHEETS):
    last = n == SHEETS - 1
    turn, shift, mat = random.uniform(-0.9, 0.9), (random.uniform(-0.03, 0.03), random.uniform(-0.03, 0.03)), white
    if n == 4:
        turn, shift = 3.4, (0.05, -0.02)
    if n == 13:
        turn, shift, mat = -2.6, (-0.03, -0.05), yellow
    if last:
        turn, shift, mat = 0, (0, 0), bright
    # The sheet under the top one is bent the same way: it is what shows while the top one is away.
    if n == SHEETS - 2:
        turn, shift = 0, (0.004, -0.004)
    bent = n >= SHEETS - 2
    top = sheet(f'sheet-{n:02d}', z, mat, turn, shift, curl=0.62 if bent else 0.0, cells=(26, 32) if bent else (8, 10))
    z += THICK + GAP
z_top = top.location.z


# The page itself: catches the shadow, stays transparent.
bpy.ops.mesh.primitive_plane_add(size=30)
ground = bpy.context.object
ground.is_shadow_catcher = True


def area(name, at, size, power, color):
    data = bpy.data.lights.new(name, 'AREA')
    data.size, data.energy, data.color = size, power, color
    obj = bpy.data.objects.new(name, data)
    obj.location = at
    obj.rotation_euler = (Vector((0, 0, 0)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(obj)


area('window', (-3.6, 3.2, 6.6), 5.2, 330, (1.0, 0.975, 0.94))
area('fill', (4.5, -3.0, 5.0), 5.0, 60, (0.94, 0.965, 1.0))
world = bpy.data.worlds.new('world')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.99, 0.975, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.56
scene.world = world

# Camera: from the front left, like a person at a desk. A long lens keeps the letters even.
cam_data = bpy.data.cameras.new('camera')
cam_data.lens, cam_data.sensor_width = 170, 36
cam = bpy.data.objects.new('camera', cam_data)
target = Vector((0.04, -0.06, 0.1))
tilt, around, far = math.radians(25), math.radians(-17), 14.9
cam.location = target + Vector((math.sin(tilt) * math.sin(around), -math.sin(tilt) * math.cos(around), math.cos(tilt))) * far
back = (cam.location - target).normalized()
right = Vector((0, 1, 0)).cross(back).normalized()
up = back.cross(right)
roll = Matrix.Rotation(math.radians(-5), 3, 'Z')
cam.rotation_euler = (Matrix((right, up, back)).transposed() @ roll).to_euler()
scene.collection.objects.link(cam)
scene.camera = cam

scene.render.engine = 'CYCLES'
scene.cycles.samples = 72
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x, scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(out / 'stack.png')



def finish_still():
    """The shadow must melt into the page: drop its faintest part and fade it before the picture ends."""
    img = bpy.data.images.load(str(out / 'stack.png'))
    img.alpha_mode = 'STRAIGHT'
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    yy, xx = np.mgrid[0:h, 0:w]
    fade = np.clip(np.minimum.reduce([xx / w, 1 - xx / w, yy / h, 1 - yy / h]) / 0.09, 0, 1)
    fade = fade * fade * (3 - 2 * fade)
    soft = np.clip((px[..., 3] - 0.05) / 0.95, 0, 1) * fade
    px[..., 3] = np.where(px[..., 3] > 0.97, px[..., 3], soft)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw, img.file_format = str(out / 'stack.png'), 'PNG'
    img.save()


if still:
    bpy.ops.render.render(write_still=True)
    finish_still()
    sys.exit()

# ---- The model ----------------------------------------------------------------------------

sheets = [o for o in scene.objects if o.name.startswith('sheet-')]
for mat in (white, bright, yellow):     # grain is added on the page, here it would only be noise
    for link in list(mat.node_tree.links):
        if link.to_socket.name == 'Normal':
            mat.node_tree.links.remove(link)


def real_mesh(objs):
    """Modifiers applied, faces that look down removed: nobody sees them."""
    for obj in objs:
        bpy.context.view_layer.objects.active = obj
        for o in scene.objects:
            o.select_set(o == obj)
        for mod in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.5], context='FACES')
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.color_attributes.new('light', 'FLOAT_COLOR', 'POINT')


def bake(objs):
    for o in scene.objects:
        o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, target='VERTEX_COLORS')


scene.cycles.samples = 256
real_mesh(sheets)
under, top = sheets[-2:]
bake(sheets[:-2] + [top])
top.hide_render = True
bake([under])
top.hide_render = False


def arrays(objs):
    pos, col, idx, base = [], [], [], 0
    for obj in objs:
        me, n = obj.data, len(obj.data.vertices)
        p, c, t = np.empty(n * 3, np.float32), np.empty(n * 4, np.float32), np.empty(len(me.polygons) * 3, np.int32)
        me.vertices.foreach_get('co', p)
        me.color_attributes['light'].data.foreach_get('color', c)
        me.polygons.foreach_get('vertices', t)
        m = np.array(obj.matrix_world)
        pos.append(p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3])
        col.append(np.clip(c.reshape(-1, 4), 0, 1))
        idx.append(t + base)
        base += n
    return np.vstack(pos), np.vstack(col), np.concatenate(idx)


def write_glb(path, parts):
    """glTF 2.0 with 16-bit numbers (KHR_mesh_quantization), a third of the usual size."""
    blob, views, accessors, meshes, nodes = b'', [], [], [], []

    def add(data, target, **accessor):
        nonlocal blob
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target,
                      **({'byteStride': 8} if target == 34962 else {})})
        accessors.append({'bufferView': len(views) - 1, **accessor})
        blob += data + b'\0' * (-len(data) % 4)
        return len(accessors) - 1

    for name, objs in parts.items():
        pos, col, idx = arrays(objs)
        if name != 'base':      # a dark rim thinner than a pixel would show as a row of dots
            col = np.maximum(col, 0.66 * np.median(col, axis=0))
        assert len(pos) < 65536
        span = float(np.abs(pos).max())
        q = np.zeros((len(pos), 4), np.int16)
        q[:, :3] = np.round(pos / span * 32767)
        c = np.round(col * 65535).astype(np.uint16)
        c[:, 3] = 65535
        attributes = {
            'POSITION': add(q.tobytes(), 34962, componentType=5122, normalized=True, count=len(q), type='VEC3',
                            min=[int(v) for v in q[:, :3].min(0)], max=[int(v) for v in q[:, :3].max(0)]),
            'COLOR_0': add(c.tobytes(), 34962, componentType=5123, normalized=True, count=len(c), type='VEC4'),
        }
        indices = add(idx.astype(np.uint16).tobytes(), 34963, componentType=5123, count=len(idx), type='SCALAR')
        meshes.append({'name': name, 'primitives': [{'attributes': attributes, 'indices': indices}]})
        nodes.append({'name': name, 'mesh': len(meshes) - 1, 'scale': [span] * 3})
        print(name, len(pos), 'points,', len(idx) // 3, 'triangles')
    doc = {'asset': {'version': '2.0', 'generator': 'scripts/hero-3d/stack.py'},
           'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
           'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes,
           'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}],
           'extras': {'sheet': [W, H, round(z_top, 5)], 'shadow': SHADOW}}
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    path.write_bytes(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) +
                     struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + blob)


SHADOW = 4.4        # side of the square the shadow picture covers
bpy.context.view_layer.update()
write_glb(out / 'stack.glb', {'base': sheets[:-2], 'under': [under], 'top': [top]})

# The shadow on the page, seen from straight above. The stack throws it but is not in the picture.
for obj in sheets:
    obj.visible_camera = False
cam_data.type, cam_data.ortho_scale = 'ORTHO', SHADOW
cam.location, cam.rotation_euler = (0, 0, 10), (0, 0, 0)
scene.cycles.samples = 200
scene.render.resolution_x = scene.render.resolution_y = 384
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 80
scene.render.filepath = str(out / 'shadow.webp')
bpy.ops.render.render(write_still=True)
