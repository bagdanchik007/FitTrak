import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { band, recommend } from "../src/api/load.ts";
test("Training load cutoffs are inclusive", () => {
  for (const [score, color] of [
    [0, "#16A34A"],
    [24, "#16A34A"],
    [25, "#EAB308"],
    [49, "#EAB308"],
    [50, "#F97316"],
    [74, "#F97316"],
    [75, "#DC2626"],
    [100, "#DC2626"],
  ])
    assert.equal(band(score)[0], color);
});
test("Primary, favorites, variety, equipment and custom exercise support", () => {
  const items = ["recent", "secondary", "old", "new", "favorite"].map((id) => ({
    id,
    name: id,
    equipment: id === "recent" ? "machine" : "band",
    muscles: {
      primary: id === "secondary" ? [] : ["core"],
      secondary: id === "secondary" ? ["core"] : [],
    },
  }));
  const load = {
    group: "core",
    exercises: [
      { id: "old", sessions: 3, last: "2026-01-01" },
      { id: "recent", sessions: 3, last: "2026-02-01" },
    ],
  };
  const fav = new Set(["secondary", "favorite"]);
  assert.deepEqual(
    recommend(items, load, fav, "").map((x) => x.id),
    ["favorite", "old", "recent", "new", "secondary"],
  );
  assert.deepEqual(
    recommend(items, load, fav, "machine").map((x) => x.id),
    ["recent"],
  );
});
test("Anatomical model is the attributed release and animations are distinct", () => {
  const data = readFileSync("public/muscular-2026.glb");
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    "b2bd504021bc433e0486261fd45ab72d504464cbb5013cefeb03d8a68d281d5c",
  );
  const json = (b) => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  assert.equal(json(data).nodes.filter((n) => n.extras?.concept).length, 462);
  const clips = json(readFileSync("public/movements.glb")).animations;
  assert.deepEqual(
    clips.map((c) => c.name),
    Object.values(JSON.parse(readFileSync("src/api/motions.json", "utf8"))),
  );
  assert.equal(new Set(clips.map((c) => c.name)).size, 56);
  for (const c of clips) {
    assert.ok(c.channels.length > 3);
    assert.ok(c.extras.extent.every((v) => Number.isFinite(v) && v > 0));
    assert.ok(c.channels.some((a) => a.target.node === 64));
  }
});
