const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
async function test() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    for (const width of [320, 390, 768, 1280]) {
      const page = await browser.newPage({
        colorScheme: "dark",
        viewport: { width, height: 820 },
      });
      page.setDefaultTimeout(18000);
      const path = require("node:path");
      const root = path.resolve(__dirname, "../dist");
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        const file = path.resolve(
          root,
          "." + (url.pathname === "/nutrition" ? "/index.html" : url.pathname),
        );
        if (
          !file.startsWith(root + path.sep) ||
          !require("node:fs").existsSync(file)
        )
          return route.abort();
        return route.fulfill({ path: file });
      });
      const errors = [];
      let writes = 0;
      page.on("pageerror", (e) => errors.push(e.name));
      await page.route("**/api/v1/**", async (route) => {
        const req = route.request(),
          u = new URL(req.url());

        if (u.pathname.endsWith("/meal-photo")) {
          assert.equal(req.postDataJSON().consent, true);
          return route.fulfill({
            json: {
              items: [
                {
                  name: "Reis",
                  grams: 100,
                  low: 80,
                  high: 130,
                  kcal: 130,
                  protein: 3,
                  carbs: 28,
                  fat: 0,
                },
              ],
              questions: ["Öl?"],
            },
          });
        }
        if (!u.pathname.includes("/daily/")) return route.fulfill({ json: [] });
        if (req.method() === "POST") {
          writes++;
          assert.equal(req.postDataJSON().kcal, 260);
        }
        return route.fulfill({
          json: {
            meals: [],
            totals: { kcal: 0, carbs: 0, fat: 0, protein: 0 },
            remaining: null,
            estimate: null,
            profile: null,
          },
        });
      });
      await page.addInitScript(() =>
        localStorage.setItem("fittrack_access", "test"),
      );
      await page.goto("https://fittrack.test/nutrition");
      await page.locator(".photo summary").click();
      await page
        .getByLabel("Foto auswählen")
        .setInputFiles(path.resolve(root, "icon-192.png"));
      await page.getByText("Zustimmen und analysieren").click();
      await page.getByLabel("Portion (g)", { exact: true }).fill("200");
      assert.equal(writes, 0);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await page.getByText("Geprüft und im Tagebuch speichern").click();
      await page.getByText("Im Tagebuch gespeichert.").waitFor();
      assert.equal(writes, 1);
      assert.deepEqual(errors, []);
      console.log(width, "OK");
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
