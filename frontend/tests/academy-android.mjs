import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 310, height: 420 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 120));
  });
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  const sheet = await browser.newPage({
    viewport: { width: 1120, height: 1330 },
  });
  await sheet.setContent(
    "<style>body{margin:0;display:grid;grid-template-columns:repeat(8,140px);background:black;color:white;text-align:center;font:12px Arial}img{width:140px;display:block}</style>",
  );
  for (const name of ["anatomy", "motion"]) {
    await p.goto(
      pathToFileURL(
        resolve(
          "../mobile/android/app/src/main/assets/fittrack/" + name + ".html",
        ),
      ).href,
    );
    const all = Object.values(JSON.parse(readFileSync("src/api/motions.json")));
    for (const id of name === "motion" ? all : [""]) {
      const config = {
        active: "",
        colors: { chest: "orange" },
        labels: {},
        running: false,
        clip: id ? "#" + id : undefined,
        seek: ["WalkingLunge", "BirdDog", "DeadBug"].includes(id) ? 0.25 : 0.5,
      };
      const prev = await p.$("canvas");
      await p.evaluate((c) => window.update(c), config);
      if (prev) await prev.waitForElementState("hidden");
      await p.waitForSelector("canvas[data-ready]");
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (id) {
        const snap = async () => p.locator("canvas").screenshot();
        const middle = await snap();
        await sheet.evaluate(
          ([id, url]) => {
            const cell = document.createElement("div");
            cell.textContent = id;
            const img = new Image();
            img.src = url;
            cell.append(img);
            document.body.append(cell);
          },
          [id, "data:image/png;base64," + middle.toString("base64")],
        );
        await p.evaluate((c) => window.update({ ...c, seek: 0 }), config);
        await p.waitForTimeout(100);
        assert.notDeepEqual(await snap(), middle, id);
      } else {
        await p.getByText("Hinten").click();
        await p.getByText("+", { exact: true }).click();
      }
    }
  }
  await sheet.screenshot({ path: process.env.TEMP + "/fittrack-poses.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Android viewer bundles, anatomy, 56 distinct start/midpoint renders offline OK",
  );
} finally {
  await browser.close();
}
