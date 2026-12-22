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
          "." + (url.pathname === "/coach" ? "/index.html" : url.pathname),
        );
        if (
          !file.startsWith(root + path.sep) ||
          !require("node:fs").existsSync(file)
        )
          return route.abort();
        return route.fulfill({ path: file });
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.name));
      await page.route("**/api/v1/**", async (route) => {
        const req = route.request(),
          u = new URL(req.url());
        if (!u.pathname.includes("/ai/"))
          return route.fulfill({ status: 200, json: [] });
        if (u.pathname.endsWith("/insights"))
          return route.fulfill({
            json: { external_provider: "Test", external_available: true },
          });
        if (u.pathname.endsWith("/chats")) return route.fulfill({ json: [] });
        if (u.pathname.endsWith("/coach")) {
          const body = req.postDataJSON();
          assert.equal(body.fitness, false);
          return route.fulfill({
            contentType: "application/x-ndjson",
            body:
              [
                {
                  delta:
                    "## Test\n\n- Beispiel\n\n| Mahlzeit | kcal |\n|---|---|\n| Reis | 200 |",
                },
                { id: "test", version: body.version + 1 },
              ]
                .map((x) => JSON.stringify(x))
                .join("\n") + "\n",
          });
        }
        return route.fulfill({ status: 204 });
      });
      await page.addInitScript(() =>
        localStorage.setItem("fittrack_access", "test"),
      );
      await page.goto("https://fittrack.test/coach");
      const button = (name) =>
        page.getByRole("button", { name, exact: true }).last();
      await page.getByLabel("Nachricht", { exact: true }).fill("Test");
      await button("Senden").click();
      await page.locator(".coach table").waitFor();
      await button("Neu generieren").click();
      await page.locator(".coach table").waitFor();
      await button("Farbschema wechseln").click();
      assert.equal(await page.locator(".coach.day").count(), 1);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.deepEqual(errors, []);
      await button("Neuer Chat").click();
      assert.equal(await page.locator(".coach article").count(), 0);
      console.log(width, "OK");
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e.message.slice(0, 400));
  process.exitCode = 1;
});
