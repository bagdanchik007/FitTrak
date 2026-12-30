// Run from frontend with KinemIQ_Mannequin.glb from KinemIQ's CC0 release 1.0.
// Rebuild illustrative cycles using the inverse bind transforms, not the idle clip.
// Parent-relative rotations keep the feet anchored during a squat. For a calf raise
// the pivot is the ball of the foot. The input digest pins the numbered joints below.
const fs = require("fs"),
  T = require("three"),
  b = fs.readFileSync(process.argv[2]),
  n = b.readUInt32LE(12),
  d = JSON.parse(b.subarray(20, 20 + n)),
  raw = b.subarray(n + 28),
  skin = d.skins[2],
  a = d.accessors[skin.inverseBindMatrices],
  start = d.bufferViews[a.bufferView].byteOffset + (a.byteOffset || 0);
if (
  require("node:crypto").createHash("sha256").update(b).digest("hex") !==
  "3d1306e089f6374dc48fa6eb1354e94bd2ef4a8b1a90886ae23821cbfda93d3d"
)
  throw Error("Unknown rig");
const bind = {},
  parents = {};
for (const [i, k] of skin.joints.entries()) {
  const m = new T.Matrix4()
    .fromArray(
      new Float32Array(raw.buffer, raw.byteOffset + start + i * 64, 16),
    )
    .invert();
  bind[k] = {
    p: new T.Vector3().setFromMatrixPosition(m),
    q: new T.Quaternion().setFromRotationMatrix(m).normalize(),
  };
  for (const c of d.nodes[k].children || []) parents[c] = k;
}
const qx = (angle) =>
  new T.Quaternion().setFromAxisAngle(
    new T.Vector3(1, 0, 0),
    (angle * Math.PI) / 180,
  );
const origin = new T.Vector3(),
  identity = new T.Quaternion();
for (const id of skin.joints) {
  const parent = bind[parents[id]] || { p: origin, q: identity };
  const node = d.nodes[id];
  node.translation = bind[id].p
    .clone()
    .sub(parent.p)
    .applyQuaternion(parent.q.clone().invert())
    .toArray();
  node.rotation = parent.q.clone().invert().multiply(bind[id].q).toArray();
  delete node.scale;
}
const segments = [raw];
let size = raw.length;
function accessor(values, type, range = {}) {
  const buf = Buffer.from(new Float32Array(values).buffer);
  const bufferView =
    d.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: buf.length,
    }) - 1;
  size += buf.length;
  segments.push(buf);
  return (
    d.accessors.push({
      bufferView,
      type,
      componentType: 5126,
      count: values.length / (type === "VEC4" ? 4 : type === "VEC3" ? 3 : 1),
      ...range,
    }) - 1
  );
}
d.animations = [];
const movement = require("./movement-poses.cjs");
const palette = {
  iron: 0xff6b00,
  metal: 0x9ca6b1,
  pad: 0x4b505c,
  orange: 0xffa744,
  steel: 0xb5babe,
};
const slots = {},
  meshes = {};
function slot(type, color, index) {
  const key = type + "_" + color;
  if (meshes[key] == null) {
    const g = (
      type === "box" ? new T.BoxGeometry() : new T.CylinderGeometry(1, 1, 1, 16)
    ).toNonIndexed();
    g.computeBoundingBox();
    const material =
      d.materials.push({
        pbrMetallicRoughness: {
          baseColorFactor: [...new T.Color(palette[color]).toArray(), 1],
          metallicFactor: 0.18,
          roughnessFactor: 0.66,
        },
      }) - 1;
    const POSITION = accessor(g.attributes.position.array, "VEC3", {
      min: g.boundingBox.min.toArray(),
      max: g.boundingBox.max.toArray(),
    });
    const NORMAL = accessor(g.attributes.normal.array, "VEC3");
    meshes[key] =
      d.meshes.push({
        primitives: [{ attributes: { POSITION, NORMAL }, material }],
      }) - 1;
  }
  const name = "gear_" + key + "_" + index;
  if (slots[name] == null) {
    slots[name] =
      d.nodes.push({ name, mesh: meshes[key], scale: [0, 0, 0] }) - 1;
    d.scenes[0].nodes.push(slots[name]);
  }
  return slots[name];
}
for (const kind of Object.values(require("../src/api/motions.json"))) {
  const steps = 48;
  const animation = { name: kind, samplers: [], channels: [] },
    tracks = new Map();
  const duration = ["BirdDog", "DeadBug", "WalkingLunge"].includes(kind)
    ? 7
    : 4;
  const input = accessor(
    Array.from({ length: steps + 1 }, (_, i) => (duration * i) / steps),
    "SCALAR",
    { min: [0], max: [duration] },
  );
  function add(id, path, value) {
    const key = id + ":" + path;
    if (!tracks.has(key)) tracks.set(key, []);
    tracks.get(key).push(...value.toArray());
  }
  const bounds = new T.Box3();
  for (let i = 0; i <= steps; i++) {
    const counts = {};
    function gear(type, a, b, r, c) {
      const key = type + c;
      const id = slot(type, c, (counts[key] = (counts[key] || 0) + 1));
      const rod = type === "rod",
        axis = b.clone().sub(a);
      const p = rod ? a.clone().lerp(b, 0.5) : a;
      add(id, "translation", p);
      add(
        id,
        "rotation",
        rod
          ? new T.Quaternion().setFromUnitVectors(
              new T.Vector3(0, 1, 0),
              axis.clone().normalize(),
            )
          : qx(r),
      );
      add(id, "scale", rod ? new T.Vector3(r, axis.length(), r) : b);
      bounds.expandByPoint(a);
      if (rod) bounds.expandByPoint(b);
    }
    const { rot, pelvis } = movement(kind, i / steps, bind, gear);
    add(
      64,
      "translation",
      pelvis
        .clone()
        .sub(bind[65].p)
        .applyQuaternion(bind[65].q.clone().invert()),
    );
    const pose = {},
      points = {};
    for (const id of skin.joints) {
      const parent = parents[id],
        world = rot[id] || pose[parent] || identity;
      pose[id] = world;
      points[id] =
        id === 64
          ? pelvis
          : parent == null
            ? bind[id].p
            : bind[id].p
                .clone()
                .sub(bind[parent].p)
                .applyQuaternion(pose[parent])
                .add(points[parent]);
      if (id !== 65) bounds.expandByPoint(points[id]);
      if (parent != null && rot[id])
        add(
          id,
          "rotation",
          pose[parent]
            .clone()
            .multiply(bind[parent].q)
            .invert()
            .multiply(world)
            .multiply(bind[id].q)
            .normalize(),
        );
    }
  }
  animation.extras = {
    center: bounds.getCenter(new T.Vector3()).toArray(),
    extent: bounds.getSize(new T.Vector3()).toArray(),
  };
  for (const [key, values] of tracks) {
    const [id, path] = key.split(":");
    if (
      !values.every(Number.isFinite) ||
      values.length !== (steps + 1) * (path === "rotation" ? 4 : 3)
    )
      throw Error(kind + key);
    const output = accessor(values, path === "rotation" ? "VEC4" : "VEC3");
    animation.channels.push({
      sampler:
        animation.samplers.push({ input, output, interpolation: "LINEAR" }) - 1,
      target: { node: Number(id), path },
    });
  }
  d.animations.push(animation);
}
d.buffers[0].byteLength = size;
d.asset.generator =
  "FitTrack / KinemIQ CC0 mannequin, original illustrative movement cycles";
const json = Buffer.from(JSON.stringify(d)),
  len = (json.length + 3) & ~3;
const header = Buffer.alloc(20 + len + 8, 32);
for (const [i, x] of [
  0x46546c67,
  2,
  header.length + size,
  len,
  0x4e4f534a,
].entries())
  header.writeUInt32LE(x, 4 * i);
json.copy(header, 20);
header.writeUInt32LE(size, 20 + len);
header.writeUInt32LE(0x004e4942, 24 + len);
fs.writeFileSync("public/movements.glb", Buffer.concat([header, ...segments]));
