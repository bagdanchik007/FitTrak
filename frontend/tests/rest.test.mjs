import test from "node:test";
import assert from "node:assert/strict";
import { restClock, fetchRestSuggestion } from "../src/api/rest.ts";

test("Satzpause zählt ab, holt nach Unterbrechungen auf und stoppt", () => {
  let now = 500;
  const clock = restClock(() => now);
  const unsub = clock.subscribe(() => {});
  try {
    clock.start(60);
    assert.equal(clock.snapshot(), 60);
    now += 22500;
    clock.extend();
    assert.equal(clock.snapshot(), 53);
    unsub();
    now += 60000;
    const off = clock.subscribe(() => {});
    assert.equal(clock.snapshot(), 0);
    clock.extend();
    assert.equal(clock.snapshot(), 15);
    clock.stop();
    assert.equal(clock.snapshot(), null);
    off();
  } finally {
    unsub();
    clock.stop();
  }
});

test("RPE oder Wiederholungen und Last nutzen die bestehenden Vorschläge", async () => {
  const set = { reps: "8", kg: "22,5", rpe: "" };
  assert.equal(
    await fetchRestSuggestion((path) => {
      assert.equal(path, "/workouts/rest-suggestion?reps=8&weight_kg=22.5");
      return { suggested_rest_seconds: 75 };
    }, set),
    75,
  );
  assert.equal(
    await fetchRestSuggestion(
      (path) => {
        assert.equal(path, "/meta/rest-suggestion?rpe=8.5&is_compound=true");
        return { rest_seconds: 120 };
      },
      { ...set, rpe: "8,5" },
    ),
    120,
  );
  for (const patch of [{ rpe: "11" }, { reps: "" }, { kg: "-1" }, { kg: "x" }])
    assert.equal(
      await fetchRestSuggestion(() => assert.fail(), { ...set, ...patch }),
      null,
    );
  await assert.rejects(fetchRestSuggestion(() => ({}), set));
});
