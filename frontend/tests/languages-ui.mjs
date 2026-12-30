import { translator } from "../src/api/languages.ts";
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
  await page.setViewportSize({ width: 320, height: 820 });
  await page.route("**/api/v1/auth/**", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
  await page.goto(url + "/login");
  await page.locator("input[type=email]").fill("test@example.invalid");
  await page.locator("input[type=password]").fill("example");
  await page.locator("form button[type=submit]").click();
  for (const c of codes) {
    await select.selectOption(c);
    await page
      .getByRole("alert")
      .getByText(
        translator(c)(
          "Anmeldung fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort.",
        ),
        { exact: true },
      )
      .waitFor();
    await fits("login " + c);
  }
  await page.goto(url + "/register");
  for (const c of codes) {
    await select.selectOption(c);
    await page
      .getByText(translator(c)("Vollständiger Name"), { exact: true })
      .waitFor();
    await fits("register " + c);
  }
  const exercise = {
    id: "bench",
    name: "Bench Press",
    muscle_group: "chest",
    equipment: "barbell",
    description:
      "Lege dich auf die Flachbank. Senke die Langhantel kontrolliert zur Brust und drücke sie wieder hoch.",
    guide: {
      secondary: "Trizeps, vordere Schulter",
      steps: [
        "Füße stabil aufstellen und Schulterblätter auf der Bank ablegen.",
      ],
      level: "Fortgeschritten",
      checks: [
        {
          issue: "Stange schwankt",
          correction:
            "Ein wechselnder Kontaktpunkt erschwert die Kontrolle. Nutze eine leichtere Last und einen reproduzierbaren Weg.",
        },
      ],
    },
  };
  await page.route("**/api/v1/exercises**", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("/bench")
        ? exercise
        : { items: [exercise], total: 1 },
    }),
  );
  await page.evaluate(() => localStorage.setItem("fittrack_access", "test"));
  for (const c of codes) {
    await page.goto(url + "/exercises");
    await select.selectOption(c);
    const t = translator(c);
    await page.getByRole("searchbox").fill(t("Bankdrücken"));
    await page.getByText(t("Bankdrücken"), { exact: true }).first().click();
    await page.getByText(t(exercise.description)).waitFor();
    await page.getByText(t(exercise.guide.steps[0])).waitFor();
    await page
      .getByText(t(exercise.guide.checks[0].issue), { exact: true })
      .click();
    await page
      .getByText(t(exercise.guide.checks[0].correction), { exact: true })
      .waitFor();
    await fits("exercise " + c);
  }
  await page.goto(url + "/templates");
  for (const c of codes) {
    await select.selectOption(c);
    for (const [name, values] of Object.entries({
      goal: ["Muskelaufbau", "Kraft", "Kraftausdauer"],
      level: ["Einstieg", "Geübt", "Fortgeschritten"],
    })) {
      const input = page.locator("select[name=" + name + "]");
      assert.deepEqual(
        await input.locator("option").allTextContents(),
        values.map(translator(c)),
      );
      for (const value of values) {
        await input.selectOption(value);
        assert.equal(await input.inputValue(), value);
      }
    }
  }
  await page.route("**/api/v1/progress/muscle-load**", (route) =>
    route.fulfill({
      json: {
        as_of: "2026-01-01",
        period: Number(new URL(route.request().url()).searchParams.get("days")),
        muscles: ["chest", "quads"].map((group, i) => ({
          group,
          score: i ? 0 : 25,
          days: i ? 0 : 2,
          sets: i ? 0 : 6,
          last: i ? null : "2026-01-01",
          recent_sets: [0, 0, 0, 0, 5, 0, 1],
          exercises: [],
        })),
      },
    }),
  );
  await page.goto(url + "/progress");
  await page.getByRole("button", { name: /^\+ 3D/ }).click();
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
  await page.getByText("Select a muscle group", { exact: true }).click();
  await page.getByRole("button", { name: /Quadriceps 0/ }).click();
  await page.getByText("No recovery data", { exact: false }).waitFor();
  await page.getByRole("button", { name: /Chest 2/ }).click();
  await page.locator("main select").first().selectOption("7");
  await page.getByText("2 / 7", { exact: true }).first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Language persistence, 77 responsive layout checks, forms, errors, exercises, frequency and group selection passed",
  );
} finally {
  await browser?.close();
  await server.close();
}
