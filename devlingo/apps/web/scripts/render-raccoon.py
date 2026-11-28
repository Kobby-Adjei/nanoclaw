"""
Render the Devlingo mascot -- a hacker raccoon in a hoodie -- in soft 3D with
Blender, as separate layers for the app's 2D animation rig.

    python render-raccoon.py OUT_DIR [preview|layers] [SIZE] [LAYER,...]

Style: a soft 3D plush. Real particle-hair fur, woven fabric on the hoodie,
glossy eyes and nose, studio key, fill and rim lights.

Then `python build-mascot-assets.py OUT_DIR` crops the layers into
public/mascot/*.webp for the app (src/components/ui/Mascot.tsx).

Every part is placed in the rig's 120 x 120 SVG space (y down) and rendered
from one orthographic camera, so each layer image drawn at (0, 0, 120, 120)
lines up exactly. Moving parts get their own layer: head, eye whites, pupils
(so the eyes can follow the pointer), each arm, the body and the tail.
"""

import math
import sys

import bpy  # must come first: the pip build of Blender only exposes bmesh after bpy loads
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/raccoon"
MODE = sys.argv[2] if len(sys.argv) > 2 else "preview"
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 640
# Optional comma-separated subset of layers to re-render, e.g. "body".
ONLY = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None


def svg(x, y, depth=0.0):
    """SVG point (y down, 0..120) to Blender space (z up, metres). Negative depth is toward the camera."""
    return Vector(((x - 60) / 100, depth / 100, (60 - y) / 100))


def srgb(hex_color, alpha=1.0):
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i : i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, alpha)


# ---------------------------------------------------------------------------
# Scene, camera, light
# ---------------------------------------------------------------------------

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 128 if MODE == "layers" else 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = SIZE
scene.render.resolution_y = SIZE
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = -0.3

world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = srgb("#3b3266")
bg.inputs["Strength"].default_value = 0.42

cam_data = bpy.data.cameras.new("Cam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 1.2
cam = bpy.data.objects.new("Cam", cam_data)
cam.location = (0, -6, 0)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam


def area_light(name, loc, power, size, color="#ffffff"):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.size = size
    data.color = srgb(color)[:3]
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    scene.collection.objects.link(obj)
    obj.rotation_euler = (Vector((0, 0, 0)) - obj.location).to_track_quat("-Z", "Y").to_euler()


area_light("Key", (-2.4, -3.4, 2.8), 560, 3.4, "#fff1e4")   # warm, big and soft: the Pixar key
area_light("Fill", (3.0, -2.8, 0.6), 110, 3.2, "#dfe6ff")   # cool fill, low: keep the form readable
area_light("Rim", (1.8, 3.0, 3.0), 850, 2.2, "#efe6ff")     # bright rim to separate the silhouette
area_light("Rim2", (-2.2, 3.0, 1.2), 380, 2.0, "#cfc2ff")   # second rim, other side
area_light("Bounce", (0, -2.0, -2.6), 90, 3.0, "#c9b8ff")

# ---------------------------------------------------------------------------
# Materials
# ---------------------------------------------------------------------------


def material(name, color, rough=0.5, sss=0.0, sheen=0.0, coat=0.0, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = srgb(color)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.04
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
        p.inputs["Subsurface Radius"].default_value = (0.9, 0.55, 0.45)
        p.inputs["Subsurface Scale"].default_value = 0.04
    if sheen:
        p.inputs["Sheen Weight"].default_value = sheen
        p.inputs["Sheen Roughness"].default_value = 0.4
    return m


FUR = material("Fur", "#8b8178", rough=0.66, sss=0.22, sheen=0.75)          # warm raccoon grey
FUR_LIGHT = material("FurLight", "#efe9e2", rough=0.64, sss=0.3, sheen=0.7)   # muzzle, brows, cheeks
MASK = material("Mask", "#1c1a19", rough=0.58, sheen=0.5)                     # near-black bandit mask
EAR_IN = material("EarInner", "#5a514b", rough=0.6, sheen=0.5)
EAR_RIM = material("EarRim", "#f2ede7", rough=0.6, sheen=0.6)
NOSE = material("Nose", "#141211", rough=0.14, coat=1.0)
EYE_WHITE = material("EyeWhite", "#fbfaff", rough=0.12, coat=1.0)
PUPIL = material("Pupil", "#120e1f", rough=0.08, coat=1.0)
HOODIE = material("Hoodie", "#4f33c8", rough=0.8, sheen=0.9)                  # deeper violet
HOODIE_DARK = material("HoodieDark", "#33209a", rough=0.82, sheen=0.8)
STRING = material("String", "#f6f3ff", rough=0.7)
AGLET = material("Aglet", "#ffbe2e", rough=0.25, metal=1.0)
PAW = material("Paw", "#2a2522", rough=0.6, sheen=0.4)
TAIL_DARK = material("TailDark", "#2b2623", rough=0.66, sss=0.15, sheen=0.7)
TAIL_LIGHT = material("TailLight", "#b8aea4", rough=0.66, sss=0.25, sheen=0.7)
def hair_material(name, color, melanin=0.0):
    """Physically based hair, tinted to the fur colour, for the fur strands themselves."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    h = nt.nodes.new("ShaderNodeBsdfHairPrincipled")
    h.parametrization = "COLOR"
    # Inputs vary with the parametrization and Blender version, so set only those present.
    for key, value in (("Color", srgb(color)), ("Roughness", 0.42), ("Radial Roughness", 0.6),
                       ("Coat", 0.25), ("Random Color", 0.12), ("Random Roughness", 0.2)):
        if key in h.inputs:
            h.inputs[key].default_value = value
    nt.links.new(h.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    return m


def woven(mat, scale=420.0, strength=0.35):
    """Fabric: a fine noise bump so the hoodie reads as knit cotton, not plastic."""
    nt = mat.node_tree
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])


woven(HOODIE)
woven(HOODIE_DARK)
woven(STRING, scale=900, strength=0.2)
woven(NOSE, scale=160, strength=0.25)  # the leathery bumps of a real nose, under a wet coat

HAIR = {
    "Fur": hair_material("HairFur", "#8b8178"),
    "FurLight": hair_material("HairLight", "#f2ede7"),
    "Mask": hair_material("HairMask", "#1f1c1b"),
    "EarRim": hair_material("HairRim", "#f2ede7"),
    "TailDark": hair_material("HairTailDark", "#2b2623"),
    "TailLight": hair_material("HairTailLight", "#bdb3a9"),
}

PHONES = material("Phones", "#26232b", rough=0.35, coat=0.6)
PHONES_ACCENT = material("PhonesAccent", "#2ee6c0", rough=0.3, coat=0.6)
PATCH = material("Patch", "#2ee6c0", rough=0.6, sheen=0.3)
INK = material("Ink", "#16113a", rough=0.6)

# ---------------------------------------------------------------------------
# Primitives
# ---------------------------------------------------------------------------

LAYERS = {}


def keep(obj, layer, mat):
    bpy.context.collection.objects.unlink(obj)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for poly in getattr(obj.data, "polygons", []):  # text and curves have none
        poly.use_smooth = True
    LAYERS.setdefault(layer, []).append(obj)
    return obj


def fur(obj, length, density=1.0, clump=0.25):
    """Grow real hair strands over a part, using the hair shader matching its colour."""
    hair_mat = HAIR.get(obj.active_material.name)
    if hair_mat is None or MODE == "flat":
        return
    obj.data.materials.append(hair_mat)
    obj.modifiers.new("fur", "PARTICLE_SYSTEM")
    st = obj.particle_systems[-1].settings
    st.type = "HAIR"
    # Advanced hair takes strand length from emission velocity and ignores hair_length,
    # which made the fur several times too long. Plain hair uses hair_length as written.
    st.use_advanced_hair = False
    # Size the fur by the part's real surface (approximated as an ellipsoid from
    # its dimensions), not its scale: scale is baked to 1 before this runs.
    a, b, c = (d / 2 for d in obj.dimensions)
    area = 4 * math.pi * ((a * b) ** 1.6 + (a * c) ** 1.6 + (b * c) ** 1.6) ** (1 / 1.6) / 3 ** (1 / 1.6)
    st.count = int(min(4000, max(150, area * 4500 * density)))
    st.hair_length = length / 100
    st.material = 2  # the hair material slot
    st.child_type = "INTERPOLATED"
    st.child_percent = 6  # children shown in the viewport (named child_nbr in older Blender)
    st.rendered_child_count = 10
    st.child_length = 0.9
    st.child_length_threshold = 0.4
    st.clump_factor = clump
    # Roughness is an absolute distance in metres, not a fraction: keep it tiny or
    # every strand frizzes outward into a dandelion.
    st.roughness_1 = 0.0035
    st.roughness_endpoint = 0.002
    st.roughness_2 = 0.0012
    st.radius_scale = 0.0016
    st.root_radius = 1.0
    st.tip_radius = 0.05
    st.use_close_tip = True
    st.render_step = 3
    st.display_step = 2
    # No factor_random: for hair it is random emission *velocity*, which stretched
    # strands to ~0.2 m (ten times the fur). Natural variation comes from roughness.
    st.factor_random = 0.0
    obj.particle_systems[-1].seed = len(obj.name) * 7


def blob(name, cx, cy, rx, ry, rz, depth, mat, layer, tilt=0.0):
    """An ellipsoid centred at SVG (cx, cy): rx, ry in SVG units, rz its thickness toward the camera."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=svg(cx, cy, depth), segments=64, ring_count=32)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (rx / 100, rz / 100, ry / 100)
    obj.rotation_euler = (0, math.radians(tilt), 0)
    return keep(obj, layer, mat)


def limb(name, a, b, r, depth, mat, layer, end_mat=None, end_r=None):
    """A capsule between two SVG points, optionally finished with a different-coloured end (a paw)."""
    pa, pb = svg(*a, depth), svg(*b, depth)
    v = pb - pa
    bpy.ops.mesh.primitive_cylinder_add(radius=r / 100, depth=v.length, location=(pa + pb) / 2, vertices=48)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = v.to_track_quat("Z", "Y").to_euler()
    keep(obj, layer, mat)
    blob(name + "_root", *a, r, r, r, depth, mat, layer)
    blob(name + "_end", *b, end_r or r, end_r or r, end_r or r, depth, end_mat or mat, layer)


# ---------------------------------------------------------------------------
# The raccoon
# ---------------------------------------------------------------------------

# Tail first, behind everything: a fat striped curl rising behind the right side.
tail_pts = []
for i in range(15):
    t = i / 14
    ang = math.radians(-20 + 115 * t)
    tail_pts.append((74 + 26 * math.sin(ang) * (0.6 + 0.4 * t), 100 - 34 * t + 6 * math.sin(t * math.pi), 6.5 + 4.5 * math.sin(t * math.pi * 0.9)))
for i, (x, y, r) in enumerate(tail_pts):
    blob(f"Tail{i}", x, y, r, r, r, 14 + i * 0.4, TAIL_DARK if (i // 3) % 2 == 0 else TAIL_LIGHT, "tail")

# Body: a soft hoodie with a darker kangaroo pocket, hood down as a bunched collar.
blob("Body", 60, 87, 20, 17, 16, 2, HOODIE, "body")
blob("Pocket", 60, 93, 11.5, 5.2, 3, -12.5, HOODIE_DARK, "body")
blob("Collar", 60, 74.5, 19, 6, 14, 3, HOODIE_DARK, "body")
blob("Hem", 60, 100.5, 18.5, 3.2, 13, 2, HOODIE_DARK, "body")
for side, x0, x1 in (("L", 55.5, 54.5), ("R", 64.5, 65.5)):
    limb(f"String{side}", (x0, 78), (x1, 88), 0.9, -15.5, STRING, "body", AGLET, 1.6)
# Headphones resting around the neck: the band behind, cups on the collarbones.
blob("PhoneBand", 60, 73, 21, 3.2, 13, 5, PHONES, "body")
for side, x in (("L", 43.5), ("R", 76.5)):
    blob(f"Cup{side}", x, 74.5, 6.2, 7.2, 4.5, -11, PHONES, "body")
    blob(f"CupRing{side}", x, 74.5, 4.3, 5.2, 1.4, -15.6, PHONES_ACCENT, "body")
# A sewn-on </> patch.
blob("Patch", 70.5, 86, 5.6, 4.3, 1.4, -15.5, PATCH, "body")
bpy.ops.object.text_add(location=svg(70.5, 86, -17.2))
label = bpy.context.active_object
label.data.body = "</>"
label.data.align_x = "CENTER"
label.data.align_y = "CENTER"
label.data.size = 0.042
label.data.extrude = 0.0008
label.rotation_euler = (math.radians(90), 0, 0)
keep(label, "body", INK)
blob("FootL", 51, 104.5, 7.5, 4.6, 8, -4, PAW, "body")
blob("FootR", 69, 104.5, 7.5, 4.6, 8, -4, PAW, "body")

# Arms: hoodie sleeves with dark paws, hanging from the shoulders.
limb("ArmL", (44, 79), (36, 93), 5.6, -2, HOODIE, "armL", PAW, 4.7)
limb("ArmR", (76, 79), (84, 93), 5.6, -2, HOODIE, "armR", PAW, 4.7)
blob("CuffL", 37.2, 91, 5.9, 2.6, 5.9, -2, HOODIE_DARK, "armL", tilt=30)
blob("CuffR", 82.8, 91, 5.9, 2.6, 5.9, -2, HOODIE_DARK, "armR", tilt=-30)

# Hood up: a larger dome behind the head, so it frames the face as a ring.
blob("Hood", 60, 44, 35, 32.5, 26, 7, HOODIE_DARK, "head")
blob("HoodLip", 60, 44, 32.5, 30, 22, 3, HOODIE, "head")
# Head: big and round (cute proportions).
blob("Head", 60, 46, 29.5, 26.5, 24, 0, FUR, "head")
# Ears poke out through the hood: grey with pale rims and dark insides.
for side, x, tilt in (("L", 36, 30), ("R", 84, -30)):
    blob(f"Ear{side}", x, 20.5, 9.5, 11.5, 5.5, -2, FUR, "head", tilt=tilt)
    blob(f"EarRim{side}", x, 20.5, 8.2, 10.2, 5.0, -2.8, EAR_RIM, "head", tilt=tilt)
    blob(f"EarIn{side}", x + (1 if side == "L" else -1), 22, 5.4, 7, 3, -4.6, EAR_IN, "head", tilt=tilt)
# Fluffy fringe tufts escaping from under the hood.
for i, (x, y, r) in enumerate(((53, 23.5, 4.2), (59.5, 22, 5.0), (66, 23.5, 4.0))):
    blob(f"Tuft{i}", x, y, r, r * 1.25, r, -14, FUR, "head", tilt=(i - 1) * -22)
# Fluffy cheek tufts, two lobes each: the raccoon silhouette.
for side, sx in (("L", -1), ("R", 1)):
    blob(f"Cheek{side}A", 60 + sx * 27, 55, 8.5, 6.8, 8, -4, FUR_LIGHT, "head", tilt=-sx * 22)
    blob(f"Cheek{side}B", 60 + sx * 30.5, 60.5, 6.5, 5, 6, -2, FUR_LIGHT, "head", tilt=-sx * 38)
# Brows: one raised, for a confident hacker look.
blob("BrowL", 46, 32.5, 8.5, 3.8, 4, -20.5, FUR_LIGHT, "head", tilt=3)
blob("BrowR", 74, 30, 8.5, 3.8, 4, -20.5, FUR_LIGHT, "head", tilt=-12)
# The bandit mask, two ovals meeting at the bridge of the nose.
blob("MaskL", 46, 44.5, 14.5, 9.5, 4, -21.5, MASK, "head", tilt=-8)
blob("MaskR", 74, 44.5, 14.5, 9.5, 4, -21.5, MASK, "head", tilt=8)
blob("Muzzle", 60, 57, 13.5, 9, 8, -20, FUR_LIGHT, "head")
blob("Nose", 60, 51.5, 4.4, 3.1, 3.2, -27, NOSE, "head")

# Eyes: big glossy whites (cute), pupils on their own layer to look around.
blob("EyeL", 46, 44.5, 7.4, 7.8, 3, -24.5, EYE_WHITE, "eyes")
blob("EyeR", 74, 44.5, 7.4, 7.8, 3, -24.5, EYE_WHITE, "eyes")
blob("PupilL", 46, 45, 5.0, 5.5, 1.6, -27.4, PUPIL, "pupils")
blob("PupilR", 74, 45, 5.0, 5.5, 1.6, -27.4, PUPIL, "pupils")

# ---------------------------------------------------------------------------
# Fur: real strands on every furry part, longest where a raccoon is fluffiest.
# ---------------------------------------------------------------------------

FUR_LENGTH = [  # (name prefix, strand length in SVG units, density)
    ("Tail", 3.4, 1.2), ("Cheek", 3.0, 1.3), ("Tuft", 3.2, 1.4), ("Head", 2.0, 1.0),
    ("Brow", 1.6, 1.2), ("Muzzle", 1.3, 1.2), ("Mask", 1.1, 1.2), ("EarRim", 1.5, 1.0), ("Ear", 1.2, 0.8),
]
for obj in [o for objs in LAYERS.values() for o in objs]:
    if obj.type != "MESH" or obj.active_material is None or obj.active_material.name not in HAIR:
        continue
    length, density = next(((l, d) for pre, l, d in FUR_LENGTH if obj.name.startswith(pre)), (1.6, 1.0))
    # Hair inherits the object's scale, so bake the ellipsoid's scale into the mesh first.
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    fur(obj, length, density)

# ---------------------------------------------------------------------------
# Render
# ---------------------------------------------------------------------------


def render(path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


if MODE == "preview":
    render(f"{OUT}/raccoon-preview.png")
else:
    # Back-to-front order the app stacks the layers in (Mascot.tsx).
    ORDER = ["tail", "body", "armL", "armR", "head", "eyes", "pupils"]
    assert sorted(ORDER) == sorted(LAYERS), LAYERS.keys()
    # Parts left out of a layer's render entirely. The arms swing well away
    # from the body (waving, cheering), so the hoodie under them must be lit as
    # if they were not there; otherwise lifting an arm uncovers a dark patch.
    ABSENT = {"body": {"armL", "armR"}}
    for i, layer in enumerate(ORDER):
        if ONLY and layer not in ONLY:
            continue
        below = {o for n in ORDER[:i] for o in LAYERS[n]}
        for name, objs in LAYERS.items():
            for o in objs:
                o.hide_render = name in ABSENT.get(layer, ())
                # Every part stays in the scene, so contact shadows and bounce
                # light land on this layer exactly as in the full render.
                # Parts stacked above it are invisible to the camera: they will
                # cover this layer in the app anyway. Parts stacked below it are
                # holdouts: wherever one is really in front, this layer is cut
                # away, so nothing hidden in 3D gets painted on top in 2D.
                o.is_holdout = o in below
                o.visible_camera = name == layer or o in below
        render(f"{OUT}/raccoon-{layer}.png")
    for objs in LAYERS.values():
        for o in objs:
            o.hide_render = False
            o.is_holdout = False
            o.visible_camera = True
    render(f"{OUT}/raccoon-preview.png")
