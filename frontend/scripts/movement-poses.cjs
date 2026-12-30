// Movement coordinates in metres, +Y up, +Z forward. Pose keys are rig joint IDs.
// All rotations here are world-space offsets from the CC0 mannequin's bind pose.
const T = require("three");
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const rx = (degrees) =>
  new T.Quaternion().setFromAxisAngle(V(1), (degrees * Math.PI) / 180);
const rz = (degrees) =>
  new T.Quaternion().setFromAxisAngle(V(0, 0, 1), (degrees * Math.PI) / 180);
const aim = (axis, v) =>
  new T.Quaternion().setFromUnitVectors(
    axis.clone().normalize(),
    v.clone().normalize(),
  );
const blend = (a, b, t) => a.clone().lerp(b, t);
const angle = (a) => (a * Math.PI) / 180;
const wave = (t) => (1 - Math.cos(2 * Math.PI * t)) / 2;
// Two-bone chain. Resolve the elbow/knee on a prescribed side of the reach axis.
function joint(target, pole, upper, lower) {
  const axis = target.clone().normalize();
  const length = T.MathUtils.clamp(
    target.length(),
    Math.abs(upper - lower) + 0.005,
    upper + lower - 0.0001,
  );
  const d = (upper ** 2 - lower ** 2 + length ** 2) / (2 * length);
  const normal = pole.clone().addScaledVector(axis, -pole.dot(axis));
  if (normal.lengthSq() < 1e-8) normal.set(1, 0, 0);
  const elbow = axis
    .clone()
    .multiplyScalar(d)
    .addScaledVector(
      normal.normalize(),
      Math.sqrt(Math.max(0, upper ** 2 - d ** 2)),
    );
  return [elbow, axis.multiplyScalar(length).sub(elbow)];
}
module.exports = function movement(kind, u, bind, gear) {
  const t = wave(u),
    alt = wave(u * 2),
    phase = u < 0.5 ? 1 : -1;
  const is = (...ids) => ids.includes(kind);
  const rot = {},
    pos = {},
    delta = (i, j) => bind[i].p.clone().sub(bind[j].p);
  const line = (a, b, r = 0.016, c = "metal") => gear("rod", a, b, r, c);
  const box = (x, y, z, w, h, d, pitch = 0, c = "pad") =>
    gear("box", V(x, y, z), V(w, h, d), pitch, c);
  const bar = (p, width = 0.93, r = 0.16) => {
    line(p.clone().add(V(-width)), p.clone().add(V(width)), 0.017);
    for (const s of [-1, 1])
      line(
        p.clone().add(V(s * (width - 0.16))),
        p.clone().add(V(s * (width - 0.08))),
        r,
        "iron",
      );
  };
  const db = (p, vertical = false, hammer = false) => {
    const axis = vertical ? V(0, 1) : hammer ? V(0, 0, 1) : V(1);
    const offset = (k) => p.clone().addScaledVector(axis, k);
    line(offset(-0.145), offset(0.145));
    for (const s of [-1, 1])
      line(offset(s * 0.082), offset(s * 0.14), 0.078, "iron");
  };
  const wire = (a, b, band = false) =>
    line(a, b, band ? 0.011 : 0.005, band ? "orange" : "steel");
  const stand = (x, z, h) => {
    box(x, h / 2, z, 0.06, h, 0.06, 0, "metal");
    box(x, 0.025, z, 0.18, 0.05, 0.54);
  };
  const seat = (y = 0.46, z = 0) => {
    box(0, y - 0.045, z, 0.38, 0.09, 0.52);
    box(0, y / 2, z, 0.12, y, 0.12, 0, "metal");
  };
  const mat = () => box(0, -0.015, 0, 0.7, 0.025, 2.4);
  let pelvis = bind[64].p.clone(),
    pitch = 0,
    spine = 0,
    neck = 0;
  const L = (s, a, b, c = 0, toe = c) => {
    const i = s === 1 ? 58 : 63;
    rot[i] = rx(a);
    rot[i - 1] = rx(b);
    rot[i - 2] = rx(c);
    rot[i - 3] = rx(toe);
  };
  const legs = (...a) => {
    L(1, ...a);
    L(-1, ...a);
  };
  legs(0, 0);
  // Hold the feet in the same position while the hip and knee angles change.
  const anchor = (end = 56) => {
    for (let id = 58; id >= end; id--) {
      const v = delta(id - 1, id);
      pelvis.add(v.clone().sub(v.applyQuaternion(rot[id])));
    }
  };
  const seated = () => {
    pelvis = V(0, 0.565, 0);
    legs(-90, -6);
    seat();
    box(0, 0.84, -0.15, 0.36, 0.78, 0.08);
  };
  const horizontal = is(
    "BenchPress",
    "ClosePress",
    "DumbbellPress",
    "Fly",
    "Incline",
  );
  const pushup = is("PushUp", "WidePushUp", "NarrowPushUp");
  const curl = is(
    "BarbellCurl",
    "CableCurl",
    "RopeCurl",
    "HammerCurl",
    "DumbbellCurl",
  );
  const squat = is("Squat", "BackSquat", "FrontSquat", "CableSquat", "Goblet");
  const hanging = is("PullUp", "HangingRaise");
  const overhead = is(
    "MilitaryPress",
    "DumbbellShoulder",
    "MachineShoulder",
    "SeatedPress",
  );
  if (squat) {
    legs(-64 * t, 25 * t);
    anchor();
    pitch = (is("FrontSquat", "Goblet") ? 21 : 32) * t;
    neck = -pitch * 0.48;
  } else if (is("CalfRaise")) {
    legs(0, 0, 26 * t, 0);
    anchor(55);
  } else if (is("Deadlift", "RomanianDeadlift", "BarbellRow", "SingleRow")) {
    const depth = is("Deadlift") ? 1 - t : is("RomanianDeadlift") ? t : 1;
    legs(
      -(is("Deadlift") ? 47 : 23) * depth,
      (is("Deadlift") ? 12 : 3) * depth,
    );
    anchor();
    pitch = (is("Deadlift") ? 54 : is("SingleRow") ? 68 : 57) * depth;
    neck = -pitch * 0.28;
    if (is("SingleRow")) {
      box(-0.3, 0.535, 0.26, 0.28, 0.09, 0.85);
      box(-0.3, 0.26, 0.26, 0.1, 0.52, 0.1, 0, "metal");
    }
  } else if (horizontal) {
    const incline = is("Incline");
    pelvis = V(0, 0.56, 0.14);
    pitch = incline ? -60 : -90;
    legs(-84, -10);
    box(0, 0.403, 0.22, 0.35, 0.09, 0.32);
    box(0, incline ? 0.623 : 0.403, -0.29, 0.35, 0.09, 0.96, incline ? 30 : 0);
    for (const z of [-0.47, 0.22])
      box(0, 0.19, z, 0.16, 0.38, 0.11, 0, "metal");
  } else if (pushup || is("Plank")) {
    mat();
    const h = is("Plank") ? 0.267 + 0.006 * t : 0.522 - 0.313 * t;
    pitch = 90 - (Math.asin((h - 0.15) / 1.39) * 180) / Math.PI;
    legs(pitch, pitch, 54, 0);
    pelvis = V(0, 0.15 + 0.87 * Math.cos(angle(pitch)), -0.37);
  } else if (is("PikePushUp")) {
    mat();
    legs(40 + 6 * t, 40 + 6 * t, 26, 0);
    pelvis = V(0, 0.82 - 0.06 * t, 0);
    pitch = 126 + 14 * t;
  } else if (is("BackExtension", "LegCurl")) {
    const y = is("LegCurl") ? 0.65 : 0.14;
    pitch = 90;
    spine = is("LegCurl") ? 0 : -17 * t;
    pelvis = V(0, y, 0);
    legs(
      90,
      90 + 99 * t * Number(is("LegCurl")),
      90 + 99 * t * Number(is("LegCurl")),
    );
    if (is("LegCurl")) {
      box(0, 0.5, 0.23, 0.46, 0.1, 1.3);
      box(0, 0.23, 0.23, 0.15, 0.46, 0.8, 0, "metal");
    } else mat();
  } else if (is("Crunch", "LegRaise", "Bridge", "DeadBug")) {
    mat();
    pitch = -90;
    pelvis = V(0, 0.135, 0);
    if (is("Crunch")) {
      legs(-138, 8);
      spine = 28 * t;
      neck = 10 * t;
    }
    if (is("LegRaise")) legs(-96 - 72 * t, -96 - 72 * t, -90 - 72 * t);
    if (is("DeadBug"))
      for (const s of [1, -1]) {
        const k = s !== phase ? alt : 0;
        L(s, -180 + 78 * k, -90 - 8 * k, -90);
      }
    if (is("Bridge")) {
      pitch = -90 - 31 * t;
      pelvis = V(0, 0.135 + 0.249 * t, -0.069 * t);
      for (const s of [1, -1]) {
        const i = s === 1 ? 58 : 63;
        const hip = pelvis.clone().add(delta(i, 64));
        const [a, b] = joint(
          V(s * 0.114, 0.09, 0.46).sub(hip),
          V(0, 1, 1),
          delta(i - 1, i).length(),
          delta(i - 2, i - 1).length(),
        );
        rot[i] = aim(delta(i - 1, i), a);
        rot[i - 1] = aim(delta(i - 2, i - 1), b);
      }
    }
  } else if (is("BirdDog")) {
    mat();
    pitch = 90;
    pelvis = V(0, 0.51, -0.21);
    for (const s of [1, -1]) {
      const k = s !== phase ? alt : 0;
      L(s, 85 * k, 90, 90);
    }
  } else if (is("Lunge", "WalkingLunge")) {
    const walk = is("WalkingLunge"),
      step = walk ? alt : t,
      lead = walk ? phase : 1;
    const stride = Math.min(1, step * 2),
      drop = Math.max(0, step * 2 - 1);
    pelvis = V(0, 0.95 - 0.102 * stride - 0.254 * drop, 0.07 * stride);
    pitch = 9 * step;
    for (const s of [1, -1]) {
      const i = s === 1 ? 58 : 63,
        front = s === lead;
      const lift = front ? 0.1 * 4 * stride * (1 - stride) : 0.112 * stride;
      const target = V(
        s * 0.114,
        0.086 + lift,
        -0.087 + stride * (front ? 0.51 : -0.27),
      );
      const [a, b] = joint(
        target.sub(pelvis).sub(delta(i, 64)),
        V(0, 0, 1),
        delta(i - 1, i).length(),
        delta(i - 2, i - 1).length(),
      );
      rot[i] = aim(delta(i - 1, i), a);
      rot[i - 1] = aim(delta(i - 2, i - 1), b);
      rot[i - 2] = rx(front ? 0 : 54 * stride);
      rot[i - 3] = rx(0);
    }
  } else if (hanging) {
    pelvis = V(0, 1.06 + (is("PullUp") ? 0.48 * t : 0), -0.075);
    if (is("HangingRaise")) legs(-94 * t, -84 * t, -84 * t);
    line(V(-0.67, 2.1, 0.035), V(0.67, 2.1, 0.035), 0.023);
  } else if (is("Dip", "BenchDip")) {
    const bench = is("BenchDip");
    pelvis = V(0, (bench ? 0.45 : 1.04) - t * (bench ? 0.26 : 0.315), 0);
    if (bench) {
      legs(-65 - 16 * t, -63 - 19 * t, -40);
      box(0, 0.39, -0.32, 0.9, 0.09, 0.34);
      box(0, 0.18, -0.32, 0.72, 0.36, 0.18);
    } else {
      pitch = 12 + 9 * t;
      legs(6, 56, 56);
      for (const s of [1, -1]) {
        line(V(s * 0.305, 1, -0.38), V(s * 0.305, 1, 0.42), 0.023);
        stand(s * 0.305, -0.38, 1);
      }
    }
  } else if (is("LegPress")) {
    pelvis = V(0, 0.49, 0);
    pitch = -38;
    legs(-57 - 65 * t, -42 + 34 * t, -48);
    box(0, 0.6, -0.27, 0.46, 0.1, 0.96, 48);
    seat(0.37);
  } else if (is("CableRow")) {
    pelvis = V(0, 0.26, 0);
    legs(-111, -67, -55);
    seat(0.15);
    stand(0, 1.38, 0.66);
  } else if (
    is(
      "LegExtension",
      "SeatedPress",
      "DumbbellShoulder",
      "PecDeck",
      "MachineShoulder",
      "LatPulldown",
    )
  ) {
    seated();
    if (is("LegExtension")) legs(-90, -6 - 81 * t, -6 - 81 * t);
    if (is("LatPulldown")) stand(0, -0.32, 2.03);
  }
  if (
    horizontal ||
    pushup ||
    is(
      "PikePushUp",
      "Bridge",
      "Crunch",
      "DeadBug",
      "LegRaise",
      "BackExtension",
      "Plank",
      "LegCurl",
      "BirdDog",
    )
  )
    rot[64] = rx(pitch);
  rot[53] = rx(pitch);
  rot[52] = rx(pitch + spine * 0.5);
  rot[51] = rx(pitch + spine);
  rot[2] = rx(pitch + spine + neck);
  pos[64] = pelvis;
  const place = (id, parent) => {
    pos[id] = pos[parent]
      .clone()
      .add(delta(id, parent).applyQuaternion(rot[parent] || rx(0)));
  };
  place(53, 64);
  place(52, 53);
  place(51, 52);
  const hands = {};
  for (const s of [1, -1]) {
    const id = s === 1 ? 25 : 49;
    place(id + 1, 51);
    const shrug = is("BarbellShrug", "DumbbellShrug");
    rot[id + 1] = rz(shrug ? 15 * t * s : 0).multiply(rot[51]);
    place(id, id + 1);
    const shoulder = pos[id];
    let reach = V(0.07 * s, -0.54, 0.06),
      pole = V(0.45 * s, -1, -1);
    const at = (x, y, z) => V(s * x, y, z).sub(shoulder);
    if (horizontal) {
      const bottom = is("ClosePress") ? 0.208 : 0.32;
      reach = V((bottom - 0.212) * s, 0.535 - 0.378 * t, 0.048 + 0.09 * t);
      if (is("Incline")) reach.z += 0.038;
      pole = V((is("ClosePress") ? 0.25 : 1) * s, -0.2, 1);
      if (is("DumbbellPress")) reach.x = s * (-0.076 + 0.246 * t);
      if (is("Fly"))
        reach = V(
          s * 0.5 * Math.sin(angle(-9 + 92 * t)),
          0.5 * Math.cos(angle(-9 + 92 * t)),
          0.056,
        );
    } else if (overhead) {
      reach = V(
        s * (is("DumbbellShoulder") ? 0.16 - 0.22 * t : 0.103),
        0.03 + 0.493 * t,
        0.19 - 0.154 * t,
      );
      pole = V(s, -1, 0.4);
    } else if (is("Squat")) reach = V(0.02 * s, -0.055, 0.526);
    else if (is("FrontSquat", "BackSquat", "Goblet", "CableSquat")) {
      const back = is("BackSquat"),
        goblet = is("Goblet");
      reach = V(
        (back ? 0.216 : goblet ? -0.142 : -0.04) * s,
        back ? 0.036 : -0.035,
        back ? -0.09 : goblet ? 0.24 : 0.144,
      ).applyQuaternion(rx(pitch));
      if (is("CableSquat")) reach = V(-0.12 * s, -0.245, 0.43);
      pole = back
        ? V(s, -1, -1)
        : is("FrontSquat")
          ? V(s, -0.15, 1)
          : V(s * 0.34, -1, 0);
    } else if (is("Deadlift", "RomanianDeadlift", "BarbellShrug")) {
      const z = is("BarbellShrug")
        ? 0.123
        : 0.145 - (is("Deadlift") ? 1 - t : t) * 0.095;
      reach = V(0.027 * s, -0.549, z - shoulder.z);
    } else if (is("BarbellRow", "SingleRow")) {
      reach = blend(V(s * 0.052, -0.536, 0), V(s * 0.03, -0.182, -0.22), t);
      if (is("SingleRow") && s === -1) reach = at(0.3, 0.61, 0.45);
    } else if (curl || is("Pushdown")) {
      const a = angle(is("Pushdown") ? 110 * (1 - t) : 9 + 126 * t);
      reach = V(
        (is("RopeCurl") ? -0.075 : 0.05) * s,
        -0.25 - 0.297 * Math.cos(a),
        0.04 + 0.297 * Math.sin(a),
      );
      pole = V(0.14 * s, -1, -0.4);
    } else if (is("TricepsExtension")) {
      const a = angle(14 + 105 * t);
      reach = V(
        -s * 0.158,
        0.25 + 0.275 * Math.cos(a),
        -0.02 - 0.275 * Math.sin(a),
      );
      pole = V(s * 0.48, 1, 0.26);
    } else if (is("Lateral", "CableRaise")) {
      const a = angle(10 + 78 * (is("CableRaise") && s < 0 ? 0 : t));
      reach = V(0.538 * s * Math.sin(a), -0.538 * Math.cos(a), 0.055);
      pole = V(s, -0.4, -1);
    } else if (pushup || is("PikePushUp", "Plank")) {
      const plank = is("Plank");
      reach = at(
        is("WidePushUp") ? 0.4 : is("NarrowPushUp") ? 0.198 : 0.27,
        0.042,
        plank ? 0.438 : is("PikePushUp") ? 0.56 : 0.13,
      );
      pole = plank
        ? V(0, -1, -1)
        : V((is("NarrowPushUp") ? 0.13 : 0.75) * s, 0, -1);
    } else if (is("BackExtension")) reach = V(0.12 * s, 0.013, 0.51);
    else if (is("LegCurl")) reach = V(s * 0.06, 0.015, 0.29);
    else if (is("BirdDog"))
      reach = V(
        s * 0.01,
        -0.47 * Math.cos(angle(s === phase ? 90 * alt : 0)),
        0.47 * Math.sin(angle(s === phase ? 90 * alt : 0)),
      );
    else if (is("Crunch")) reach = V(-s * 0.04, 0.158, 0.41);
    else if (is("LegRaise", "Bridge")) reach = V(s * 0.064, -0.046, 0.532);
    else if (is("DeadBug")) {
      const a = angle(s === phase ? 82 * alt : 0);
      reach = V(0, 0.54 * Math.cos(a), -0.54 * Math.sin(a));
    } else if (hanging || is("LatPulldown")) {
      reach = is("LatPulldown")
        ? at(0.36, 1.565 - 0.566 * t, 0.19)
        : at(0.324, 2.1, 0.035);
      pole = V(s, -0.85, -0.37);
    } else if (is("CableRow", "BandRow", "BandPress", "CablePress")) {
      const press = is("BandPress", "CablePress");
      reach = blend(
        V(s * (press ? 0.18 : 0.016), press ? -0.095 : -0.25, 0.126),
        V(-s * 0.082, press ? -0.066 : -0.165, 0.51),
        press ? t : 1 - t,
      );
      pole = V(s * (press ? 1 : 0.21), -0.69, -1);
    } else if (is("Dip", "BenchDip")) {
      reach = is("Dip") ? at(0.305, 1, 0.005) : at(0.265, 0.467, -0.174);
      pole = V(s * 0.22, 0.25, -1);
    } else if (is("PecDeck")) {
      const a = angle(12 + 63 * t);
      reach = V(
        s * (0.261 * Math.cos(a) - 0.205 * t),
        0.244,
        0.256 * Math.sin(a) + 0.045,
      );
      pole = V(s * 0.26, -1, 0.45);
    } else if (is("LegPress", "LegExtension"))
      reach = V(0.061 * s, -0.39, 0.19);
    hands[s] = shoulder.clone().add(reach.clone().clampLength(0, 0.549));
    const [up, low] = joint(reach, pole, 0.251, 0.299);
    const axis = V(s);
    rot[id] = aim(axis, up);
    rot[id - 1] = aim(axis, low);
    rot[id - 2] =
      pushup || (is("PikePushUp", "BirdDog") && reach.y < -0.4)
        ? aim(axis, V(0, 0, 1))
        : rot[id - 1];
  }

  const mid = blend(hands[1], hands[-1], 0.5);
  if (
    is(
      "BenchPress",
      "ClosePress",
      "Incline",
      "BackSquat",
      "FrontSquat",
      "Deadlift",
      "RomanianDeadlift",
      "BarbellRow",
      "BarbellShrug",
      "MilitaryPress",
      "BarbellCurl",
      "SeatedPress",
    )
  )
    bar(mid, 0.95, is("Deadlift") ? 0.216 : 0.155);
  if (is("Goblet", "TricepsExtension")) db(mid, true);
  if (is("SingleRow")) db(hands[1], false, true);
  for (const s of [-1, 1]) {
    const h = hands[s];
    if (
      is(
        "DumbbellPress",
        "Fly",
        "DumbbellCurl",
        "HammerCurl",
        "DumbbellShoulder",
        "Lateral",
        "DumbbellShrug",
        "WalkingLunge",
      )
    )
      db(h, false, is("Fly", "HammerCurl", "DumbbellShrug", "WalkingLunge"));
    if (is("MachineShoulder", "PecDeck")) {
      const pivot = V(s * 0.53, 1.35, -0.24);
      stand(pivot.x, pivot.z, pivot.y);
      line(pivot, h, 0.024);
      const grip = is("PecDeck") ? V(0, 0.15) : V(0.12);
      line(h.clone().sub(grip), h.clone().add(grip), 0.024, "orange");
    }
    if (
      is(
        "BandRow",
        "BandPress",
        "CablePress",
        "CableRow",
        "RopeCurl",
        "CableSquat",
      )
    ) {
      const band = is("BandRow", "BandPress"),
        press = is("BandPress", "CablePress");
      const anchor = V(
        s * (press ? 0.59 : 0.06),
        press ? 1.23 : is("BandRow") ? 1.15 : is("CableRow") ? 0.59 : 0.09,
        press ? -0.79 : is("CableRow") ? 1.38 : 1.04,
      );
      if (!is("CableRow")) stand(anchor.x, anchor.z, Math.max(anchor.y, 0.8));
      wire(h, anchor, band);
      line(
        h.clone().add(V(0, -0.07)),
        h.clone().add(V(0, 0.07)),
        0.02,
        "orange",
      );
    }
  }
  if (is("CableRaise", "CableCurl", "Pushdown")) {
    const high = is("Pushdown"),
      single = is("CableRaise");
    const a = V(single ? -0.51 : 0, high ? 2.16 : 0.08, single ? 0.24 : 0.87);
    stand(a.x, a.z, high ? 2.16 : 0.85);
    wire(single ? hands[1] : mid, a);
    if (single)
      line(
        hands[1].clone().add(V(0, 0, -0.07)),
        hands[1].clone().add(V(0, 0, 0.07)),
      );
    else line(mid.clone().add(V(-0.34)), mid.clone().add(V(0.34)));
  }
  if (is("LatPulldown")) {
    line(mid.clone().add(V(-0.58)), mid.clone().add(V(0.58)), 0.021);
    line(V(0, 2.03, -0.32), V(0, 2.03, 0.19), 0.04);
    wire(mid, V(0, 2.03, 0.19));
  }
  if (is("LegCurl", "LegExtension", "LegPress")) {
    const ankle = pelvis
      .clone()
      .add(delta(58, 64))
      .add(delta(57, 58).applyQuaternion(rot[58]))
      .add(delta(56, 57).applyQuaternion(rot[57]));
    ankle.x = 0;
    if (is("LegPress"))
      box(0, ankle.y + 0.08, ankle.z + 0.14, 0.6, 0.07, 0.53, -48);
    else {
      ankle.add(
        V(0, 0, is("LegCurl") ? -0.105 : 0.105).applyQuaternion(rot[57]),
      );
      line(
        ankle.clone().add(V(-0.25)),
        ankle.clone().add(V(0.25)),
        0.071,
        "iron",
      );
    }
  }
  return { rot, pelvis };
};
