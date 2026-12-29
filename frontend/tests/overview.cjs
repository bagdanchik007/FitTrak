const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(7500);
    const base = "http://localhost:5173/";
    await page.route("**/api/v1/**", (route) => {
      const url = route.request().url();
      if (url.endsWith("/water"))
        return route.fulfill({
          json: {
            day: url.split("/").at(-2),
            total_ml: 750,
            goal_ml: 1500,
            reminder_hour: null,
            entries: [],
            week: {},
          },
        });
      return route.fulfill({
        json: url.includes("/workouts?")
          ? []
          : {
              full_name: "Alex",
              from_date: "2026-12-21",
              to_date: "2026-12-27",
              total_volume_kg: 2100,
              previous_7d_volume_kg: 1300,
              volume_last_30_days: [],
              workouts: 3,
              weekly_goal: 4,
              profile: { steps: 10000, kcal: 2000 },
              log: { steps: 7180, distance_m: 5200 },
              distance: 5.2,
              meals: [{}],
              remaining: 160,
              totals: { kcal: 1840, protein: 110, carbs: 190, fat: 68 },
            },
      });
    });
    page.on("pageerror", (e) => console.error(e.message));
    await page.goto(base);
    await page.getByRole("heading", { name: /Dein Training/ }).waitFor();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 840 });
      await page.locator(".welcome-hero img").evaluate((img) => img.decode());
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.FT_SCREEN_DIR)
        await page.screenshot({
          path: process.env.FT_SCREEN_DIR + "/welcome-" + width + ".png",
          fullPage: true,
        });
    }
    for (const path of ["register", "login"]) {
      await page.locator('.welcome-hero a[href="/' + path + '"]').click();
      await page.locator("main form").waitFor();
      assert.equal(new URL(page.url()).pathname, "/" + path);
      await page.goBack();
    }
    await page.evaluate(() => localStorage.setItem("fittrack_access", "test"));
    await page.reload();
    await page.locator(".activity-hero").waitFor();
    assert.equal(new URL(page.url()).pathname, "/dashboard");
    assert.match(await page.locator(".activity-hero").innerText(), /72 %/);
    for (const width of [320, 390, 759, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 });
      await page.waitForTimeout(200);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      assert.equal(
        await page
          .locator(".activity-hero")
          .evaluate((e) => getComputedStyle(e).backgroundColor),
        "rgb(23, 23, 23)",
      );
      assert.equal(
        await page
          .locator(".min-h-screen")
          .first()
          .evaluate((e) => getComputedStyle(e).backgroundColor),
        "rgb(10, 10, 10)",
      );
      assert.equal(
        await page
          .locator("header .lucide-dumbbell")
          .first()
          .evaluate((e) => getComputedStyle(e).color),
        "rgb(255, 107, 0)",
      );
      if (width === 759 && process.env.FT_SCREEN)
        await page.screenshot({ path: process.env.FT_SCREEN });
      console.log(width, "OK");
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
