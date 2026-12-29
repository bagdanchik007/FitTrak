// Use a disposable account on the isolated API at port 8020 and local Vite.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
async function run() {
  const token = process.env.FT_TEST_TOKEN;
  assert.ok(token);
  const paths = Array.from(
    fs
      .readFileSync(path.resolve(__dirname, "../src/App.tsx"), "utf8")
      .matchAll(/<Route path="([a-z-]+)"/g),
    (m) => m[1],
  );
  assert.ok(paths.length >= 19);
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const errors = [];
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.on("pageerror", (e) => errors.push(e.name));
    await page.route("**/api/v1/**", async (route) => {
      const url = new URL(route.request().url());
      const water =
        process.env.FT_WATER_TEST &&
        /^\/api\/v1\/daily\/(water\/settings|[0-9-]+\/water(\/[a-f0-9-]+)?)$/.test(
          url.pathname,
        );
      if (
        route.request().method() !== "GET" &&
        !water &&
        !(
          process.env.FT_LIBRARY_TEST &&
          /^\/api\/v1\/meal-templates(\/|$)/.test(url.pathname)
        )
      ) {
        errors.push(url.pathname);
        return route.abort();
      }
      const response = await route
        .fetch({
          url: "http://127.0.0.1:8020" + url.pathname + url.search,
          maxRedirects: 0,
        })
        .catch(() => null);
      if (!response) {
        errors.push(url.pathname + " Test-API nicht erreichbar");
        return route.abort();
      }
      if (!response.ok()) errors.push(url.pathname + " " + response.status());
      return route.fulfill({ response });
    });
    await page.addInitScript((token) => {
      if (
        location.origin === "http://localhost:5173" &&
        !["/login", "/register"].includes(location.pathname)
      )
        localStorage.setItem("fittrack_access", token);
    }, token);
    for (const name of paths) {
      await page.goto("http://localhost:5173/" + name, {
        waitUntil: "networkidle",
      });
      assert.equal(new URL(page.url()).pathname, "/" + name);
      await page.locator("main").waitFor({ timeout: 5000 });
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 820 });
        await page.waitForTimeout(120);
        if (width === 390 && process.env.FT_SCREEN_DIR) {
          await page.screenshot({
            path: path.join(process.env.FT_SCREEN_DIR, name + ".png"),
          });
        }
        const view = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          getComputedStyle(document.body).backgroundColor,
          document.querySelector("main").innerText.length,
        ]);
        if (view[0] > width + 1 || view[1] !== "rgb(10, 10, 10)" || view[2] < 3)
          errors.push([name, width, view]);
      }
      if (name === "progress") {
        const panel = page.getByRole("region", { name: "Muskelübersicht" });
        const img = panel.locator("img");
        await img.evaluate((el) => el.decode());
        const box = await img.boundingBox();
        await img.click({
          position: { x: (box.width * 326) / 480, y: (box.height * 80) / 260 },
        });
        await panel
          .getByRole("heading", { name: "Rücken", exact: true })
          .waitFor({ timeout: 4000 });
        await panel.getByRole("button", { name: /^Beine/ }).click();
        await page.getByLabel("Zeitraum").selectOption("7");
        await panel.getByRole("button", { name: /^Beine/ }).click();
        await panel
          .getByText(/Für diese Gruppe fehlen/)
          .waitFor({ timeout: 4000 });
        await panel.getByRole("button", { name: /^Brust/ }).click();
        if (process.env.FT_MUSCLE_TEST) {
          assert.deepEqual(await panel.locator("li b").allTextContents(), [
            "0",
            "0",
            "3",
            "0",
            "0",
            "0",
            "3",
          ]);
          assert.match(await panel.locator("article").innerText(), /2.400 kg/);
        }
        if (process.env.FT_SCREEN_DIR)
          await panel.screenshot({
            path: path.join(process.env.FT_SCREEN_DIR, "muscles-web.png"),
          });
      }
      if (name === "workouts" && process.env.FT_TEST_CATALOG) {
        const click = (name) =>
          page
            .getByRole("button", { name, exact: true })
            .click({ timeout: 8000 });
        await page.setViewportSize({ width: 320, height: 820 });
        await click("+ Training erfassen");
        await click("+ Satz hinzufügen");
        await page
          .locator("fieldset select")
          .first()
          .selectOption({ label: "Bankdrücken" });
        await page.getByLabel("Wdh.").fill("8");
        await page.getByPlaceholder("1–10").fill("8");
        await click("Vorschlag starten");
        await click("+15 s");
        assert.match(await page.getByRole("timer").innerText(), /^2:1[0-5]$/);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await click("Beenden");
      }
      if (name === "dashboard" && process.env.FT_WATER_TEST) {
        const card = page.getByRole("region", { name: "Wasser" });
        const tap = (name) =>
          card
            .getByRole("button", { name, exact: true })
            .click({ timeout: 8000 });
        const wait = (text) =>
          card
            .getByText(text, { exact: true })
            .first()
            .waitFor({ timeout: 8000 });
        await tap("Trinkverlauf & Ziel");
        await card.getByLabel("Trinkziel pro Tag (ml)").fill("1500");
        await card.getByLabel("Erinnerung ab (0–23 Uhr)").fill("0");
        await tap("Trinkziel speichern");
        await wait(
          "Trinkerinnerung · Möchtest du dein Wasserprotokoll ergänzen?",
        );
        await tap("+ 250 ml");
        await tap("+ 500 ml");
        await card.getByLabel("Eigene Menge (ml)").fill("125");
        await tap("Wasser eintragen");
        await wait("Noch 625 ml");
        assert.equal(
          await card.getByRole("progressbar").getAttribute("aria-valuenow"),
          "58",
        );
        await card.getByRole("button", { name: "Entfernen" }).first().click();
        await tap("Löschen bestätigen");
        await wait("Noch 750 ml");
        await tap("Vortag");
        await wait("Noch keine Einträge.");
        await tap("+ 750 ml");
        await wait("Noch 750 ml");
        await tap("Heute");
        await wait("1.500 ml in 7 Tagen · Ø 214 ml pro Tag");
        for (const width of [320, 390, 768, 1440]) {
          await page.setViewportSize({ width, height: 820 });
          await page.waitForTimeout(500);
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (process.env.FT_SCREEN_DIR)
            await card.screenshot({
              path: path.join(
                process.env.FT_SCREEN_DIR,
                "water-" + width + ".png",
              ),
            });
        }
      }
      if (name === "nutrition" && process.env.FT_LIBRARY_TEST) {
        await page.getByText("Vorlagen & Favoriten", { exact: false }).click();
        await page.getByText("Aus Tagesprotokoll erstellen").click();
        await page.getByRole("button", { name: /Haferflocken/ }).click();
        await page.getByLabel("Vorlagenname").fill("Frühstück");
        await page.getByText("Vorlage speichern", { exact: true }).click();
        await page.getByText("Als Favorit", { exact: true }).click();
        await page.getByText("Favorit entfernen", { exact: true }).waitFor();
        await page.getByRole("button", { name: /^Am .* eintragen/ }).click();
        await page.getByText("Im Tagebuch eingetragen.").waitFor();
      }
      if (name === "dashboard") {
        await page.getByText("Übersicht anpassen").click();
        await page.getByLabel("Wasser nach oben").click();
        await page.reload({ waitUntil: "networkidle" });
        await page.getByText("Übersicht anpassen").click();
        assert.equal(
          await page.getByLabel("Schnellaktionen nach unten").isDisabled(),
          true,
        );
        await page.getByText("Reihenfolge zurücksetzen").click();

        const toggle = page.getByRole("button", {
          name: /Wochenbericht und Coach/,
        });
        await toggle.click();
        await page.reload({ waitUntil: "networkidle" });
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        await toggle.click();
      }
      console.log(name, errors.length);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.split("\nCall log:")[0]);
  process.exitCode = 1;
});
