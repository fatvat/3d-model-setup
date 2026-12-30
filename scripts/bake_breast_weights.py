#!/usr/bin/env python3
"""Make a character model's breast bones usable by the game.

The model's file paints its Breast.L / Breast.R bones as a fifth influence (JOINTS_1) of at
most ~16 %. three.js reads four influences per vertex, so those bones would move nothing.
This keeps the painted area and its falloff, strengthens it, and stores it in the four
influences the game reads. Run it on a new export of the model, then convert the picture:

  python3 scripts/bake_breast_weights.py in.glb /tmp/baked.glb
  bunx @gltf-transform/cli webp /tmp/baked.glb public/models/elise_v2_c.glb --quality 90
"""
import json, struct, sys
import numpy as np

SHARE_MAX = 0.92   # share of the bone at the most strongly painted vertex
SHARE_CURVE = 0.6  # below 1 widens the fully soft middle; the edge still fades to nothing

src, dst = sys.argv[1], sys.argv[2]
f = open(src, "rb"); head = f.read(12)
n, _ = struct.unpack("<II", f.read(8)); j = json.loads(f.read(n))
bl, _ = struct.unpack("<II", f.read(8)); b = bytearray(f.read(bl))
CT = {5121: np.uint8, 5123: np.uint16, 5126: np.float32}

def where(i):
    a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
    dt = np.dtype(CT[a["componentType"]]); size = dt.itemsize * 4
    return bv.get("byteOffset", 0) + a.get("byteOffset", 0), bv.get("byteStride", size), dt, a["count"]

def read(i):
    off, stride, dt, count = where(i)
    return np.stack([np.frombuffer(b, dtype=dt, count=4, offset=off + k * stride) for k in range(count)]).copy()

def write(i, values):
    off, stride, dt, count = where(i)
    for k in range(count):
        b[off + k * stride: off + k * stride + dt.itemsize * 4] = values[k].astype(dt).tobytes()

joints = j["skins"][0]["joints"]
breast = [i for i, node in enumerate(joints) if j["nodes"][node].get("name", "").startswith("Breast")]
assert breast, "no Breast bones in the skin"
done = 0
for mesh in j["meshes"]:
    for prim in mesh["primitives"]:
        at = prim["attributes"]
        if "JOINTS_1" not in at: continue
        J0, W0, J1, W1 = (read(at[k]) for k in ("JOINTS_0", "WEIGHTS_0", "JOINTS_1", "WEIGHTS_1"))
        W0 = W0.astype(np.float64)
        for bone in breast:
            painted = np.where((J1 == bone) & (W1 > 0), W1, 0).sum(1)
            top = painted.max()
            for v in np.nonzero(painted > 0)[0]:
                share = SHARE_MAX * (painted[v] / top) ** SHARE_CURVE
                weakest = int(np.argmin(W0[v]))
                W0[v, weakest] = 0
                W0[v] *= (1 - share) / (W0[v].sum() or 1)
                W0[v, weakest] = share
                J0[v, weakest] = bone
                done += 1
        W0 /= W0.sum(1, keepdims=True)
        write(at["JOINTS_0"], J0); write(at["WEIGHTS_0"], W0)
        del at["JOINTS_1"], at["WEIGHTS_1"]
assert done, "no vertex is painted to a Breast bone"
out = json.dumps(j, separators=(",", ":")).encode(); out += b" " * (-len(out) % 4)
with open(dst, "wb") as o:
    o.write(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(out) + 8 + len(b)))
    o.write(struct.pack("<II", len(out), 0x4E4F534A)); o.write(out)
    o.write(struct.pack("<II", len(b), 0x004E4942)); o.write(b)
print(f"{done} vertices now follow {len(breast)} breast bones")
