// Run from frontend with KinemIQ_Mannequin.glb from KinemIQ's CC0 release 1.0.
// Rebuild two illustrative cycles using the inverse bind transforms, not the idle clip.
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
for (const kind of ["Squat", "CalfRaise"]) {
  const squat = kind === "Squat",
    steps = 60;
  const animation = { name: kind, samplers: [], channels: [] },
    tracks = new Map();
  const input = accessor(
    Array.from({ length: steps + 1 }, (_, i) => i / 15),
    "SCALAR",
    { min: [0], max: [4] },
  );
  function add(id, path, value) {
    const k = id + ":" + path;
    if (!tracks.has(k)) tracks.set(k, []);
    tracks.get(k).push(...value.toArray());
  }
  for (let i = 0; i <= steps; i++) {
    const t = (1 - Math.cos((2 * Math.PI * i) / steps)) / 2;
    const pose = {};
    const trunk = qx(squat ? 32 * t : 0);
    const thigh = qx(squat ? -64 * t : 0),
      shin = qx(squat ? 25 * t : 0),
      foot = qx(squat ? 0 : 26 * t);
    const offset = (id, rot) => {
      const v = bind[id].p.clone().sub(bind[parents[id]].p);
      return v.clone().sub(v.applyQuaternion(rot));
    };
    const shift = offset(57, thigh).add(offset(56, shin)).add(offset(55, foot));
    add(
      64,
      "translation",
      bind[64].p
        .clone()
        .add(shift)
        .sub(bind[65].p)
        .applyQuaternion(bind[65].q.clone().invert()),
    );
    for (const id of skin.joints) {
      let rot = pose[parents[id]] || identity;
      if ([58, 63].includes(id)) rot = thigh;
      if ([57, 62].includes(id)) rot = shin;
      if ([56, 61].includes(id)) rot = foot;
      if ([55, 60].includes(id)) rot = identity;
      if (id === 53) rot = trunk;
      if ([25, 49].includes(id)) {
        const side = id === 25 ? 1 : -1;
        rot = new T.Quaternion().setFromUnitVectors(
          new T.Vector3(side, 0, 0),
          new T.Vector3(
            0.08 * side,
            squat ? -0.15 : -1,
            squat ? 1 : 0.04,
          ).normalize(),
        );
      }
      pose[id] = rot;
      const parent = parents[id];
      if (parent != null && rot !== pose[parent])
        add(
          id,
          "rotation",
          pose[parent]
            .clone()
            .multiply(bind[parent].q)
            .invert()
            .multiply(rot)
            .multiply(bind[id].q)
            .normalize(),
        );
    }
  }
  for (const [key, values] of tracks) {
    const [id, path] = key.split(":");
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
