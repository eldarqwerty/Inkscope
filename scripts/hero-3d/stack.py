"""Builds the stack of contracts for the home page in Blender and renders a still.

  pip install bpy==5.3.1          (Python 3.13, no Blender window needed)
  python scripts/hero-3d/stack.py OUT_DIR [--quick]

Writes stack.png (transparent, with the shadow), stack.glb (compressed model) and stack.json:
where the four corners of the top sheet are in the picture, so the page can lay real HTML
text on it. The model has no text at all.
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

out = Path(sys.argv[1]).resolve()
quick = '--quick' in sys.argv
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
    top = sheet(f'sheet-{n:02d}', z, mat, turn, shift, curl=0.62 if last else 0.0, cells=(36, 44) if last else (8, 10))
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
scene.cycles.samples = 24 if quick else 72
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x, scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 50 if quick else 100
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(out / 'stack.png')

bpy.context.view_layer.update()
corners = {}
for name, x, y in (('tl', -1, 1), ('tr', 1, 1), ('br', 1, -1), ('bl', -1, -1)):
    p = world_to_camera_view(scene, cam, Vector((x * W / 2, y * H / 2, z_top)))
    corners[name] = [round(p.x, 5), round(1 - p.y, 5)]
(out / 'stack.json').write_text(json.dumps({'sheet': [W, H], 'corners': corners}, indent=1))
bpy.ops.render.render(write_still=True)

# The shadow must melt into the page: drop its faintest part and fade it before the picture ends.
img = bpy.data.images.load(str(out / 'stack.png'))
img.alpha_mode = 'STRAIGHT'
iw, ih = img.size
px = np.empty(iw * ih * 4, dtype=np.float32)
img.pixels.foreach_get(px)
px = px.reshape(ih, iw, 4)
yy, xx = np.mgrid[0:ih, 0:iw]
edge = np.minimum.reduce([xx / iw, 1 - xx / iw, yy / ih, 1 - yy / ih])
fade = np.clip(edge / 0.09, 0, 1)
fade = fade * fade * (3 - 2 * fade)
solid = px[..., 3] > 0.97
soft = np.clip((px[..., 3] - 0.05) / 0.95, 0, 1) * fade
px[..., 3] = np.where(solid, px[..., 3], soft)
img.pixels.foreach_set(px.ravel())
img.filepath_raw, img.file_format = str(out / 'stack.png'), 'PNG'
img.save()

if not quick:
    for obj in scene.objects:
        obj.select_set(obj.name.startswith('sheet-'))
    bpy.ops.export_scene.gltf(filepath=str(out / 'stack.glb'), use_selection=True, export_apply=True,
                              export_draco_mesh_compression_enable=True, export_yup=True)
print('done', corners)
