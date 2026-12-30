import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const code = ts.transpileModule(
  readFileSync(new URL("../src/mealImage.ts", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
for (const scenario of ["success", "oversized", "decode failure", "source"]) {
  test(
    "meal photo prepares a bounded JPEG and releases temporary resources: " +
      scenario,
    async () => {
      const events = [];
      const modules = {
        "expo-file-system": {
          File: class {
            constructor(uri) {
              this.uri = uri;
            }
            delete() {
              events.push(this.uri);
            }
          },
        },
        "expo-image-manipulator": {
          SaveFormat: { JPEG: "jpeg" },
          ImageManipulator: {
            manipulate(uri, options) {
              assert.equal(uri, "original");
              assert.deepEqual(options, { maxWidth: 1280, maxHeight: 1280 });
              return {
                release() {
                  events.push("context");
                },
                async renderAsync() {
                  if (scenario === "decode failure") throw Error("decode");
                  return {
                    release() {
                      events.push("image");
                    },
                    async saveAsync(options) {
                      assert.equal(options.format, "jpeg");
                      assert.equal(options.base64, true);
                      return {
                        uri: scenario === "source" ? uri : "temporary",
                        base64:
                          scenario === "oversized"
                            ? "a".repeat(5592412)
                            : "encoded",
                      };
                    },
                  };
                },
              };
            },
          },
        },
      };
      const mod = {};
      new Function("require", "exports", code)((name) => modules[name], mod);
      const result = mod.mealImage("original");
      if (scenario === "oversized")
        await assert.rejects(result, /Bild zu groß/);
      else if (scenario === "decode failure")
        await assert.rejects(result, /decode/);
      else assert.equal(await result, "encoded");
      assert.deepEqual(
        events,
        scenario === "decode failure"
          ? ["context"]
          : scenario === "source"
            ? ["image", "context"]
            : ["temporary", "image", "context"],
      );
    },
  );
}
