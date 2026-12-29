import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 46132, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/v1/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("/analysis?")
        ? {
            as_of: "2026-01-01",
            strength: [],
            volume: {},
            interval: 3,
            muscles: [
              {
                group: "chest",
                daily_sets: { "2025-12-30": 5, "2026-01-01": 1 },
                sets: 6,
                rest_days: 0,
                volume: 200,
                exercises: [],
              },
            ],
          }
        : [],
    }),
  );
  const url = "http://127.0.0.1:46132";
  await page.goto(url);
  const select = page.locator("select:visible").first();
  const codes = ["de", "en", "ru", "it", "fr", "es", "pt"];
  const fits = async (label) =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      label,
    );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    for (const c of codes) {
      await select.selectOption(c);
      await page.locator("html[lang=" + c + "]").waitFor();
      await fits("home " + c + width);
    }
  }
  await page.reload();
  await page.locator("html[lang=pt]").waitFor();
  await page.evaluate(() => localStorage.setItem("fittrack_access", "test"));
  await page.goto(url + "/progress");
  await page.getByText("2 / 30", { exact: true }).first().waitFor();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    for (const c of codes) {
      await select.selectOption(c);
      await page.locator("html[lang=" + c + "]").waitFor();
      await fits("progress " + c + width);
    }
  }
  await select.selectOption("en");
  await page.getByRole("button", { name: /Back 0/ }).click();
  await page.getByText("No recovery data", { exact: false }).waitFor();
  await page.getByRole("button", { name: /Chest 2/ }).click();
  await page.locator("main select").selectOption("7");
  await page.getByText("2 / 7", { exact: true }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Language persistence, 56 responsive layout checks, frequency and group selection passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
