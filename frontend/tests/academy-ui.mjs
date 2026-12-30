import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 46133, strictPort: true },
});
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 120));
  });
  const x = {
    id: "00000000-0000-0000-0000-000000000001",
    name: "Kniebeuge ohne Gewicht",
    muscle_group: "legs",
    equipment: "bodyweight",
    muscles: {
      primary: ["quads", "glutes"],
      secondary: ["core"],
      movement: "Kniebeuge ohne Gewicht",
    },
    guide: {
      steps: ["Start", "Bewegung", "Ende"],
      level: "Grundlagen",
      mistake: "Test",
      correction: "Test",
    },
  };
  let periods = [],
    posted = [];
  await page.route("**/api/v1/**", (route) => {
    const u = new URL(route.request().url()),
      path = u.pathname.slice(7);
    let json = [];
    if (path === "/progress/analysis")
      json = {
        muscles: [],
        as_of: "2026-01-01",
        strength: [],
        volume: {},
        interval: 3,
      };
    if (path === "/progress/muscle-load") {
      periods.push(u.searchParams.get("days"));
      json = {
        muscles: ["quads", "glutes"].map((group, i) => ({
          group,
          score: 75 - i * 25,
          sets: 3,
          reps: 24,
          days: 2,
          sessions: 2,
          volume: 360,
          relative_intensity: 80,
          unweighted_sets: 0,
          exercises: [],
        })),
      };
    }
    if (path === "/exercises") json = { items: [x], total: 1 };
    if (path === "/exercises/" + x.id) json = x;
    if (path === "/templates") json = [{ id: "plan", name: "A" }];
    if (path === "/workouts/count") json = { count: 0 };
    if (
      path === "/workouts" &&
      u.searchParams.has("limit") &&
      u.searchParams.get("limit") !== "11"
    )
      json = [{ id: "day", title: "A", sets: [{ set_number: 3 }] }];
    if (route.request().method() === "POST") {
      posted.push(route.request().postDataJSON());
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json });
  });
  const base = "http://127.0.0.1:46133";
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem("fittrack_access", "test"));
  await page.goto(base + "/workouts");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.getByRole("button", { name: /Belastung & Erholung/ }).click();
  const canvas = page.locator("canvas[data-ready]");
  await canvas.first().waitFor();
  for (const period of ["7 Tage", "90 Tage", "Gesamtzeitraum"]) {
    const response = page.waitForResponse((r) =>
      r.url().includes("/progress/muscle-load?days="),
    );
    await click(period);
    await response;
    await canvas.first().waitFor();
  }
  assert.deepEqual(periods, ["30", "7", "90", "all"]);
  await click("Hinten");
  await click("Vorne");
  await click("Vergrößern");
  await page.getByText("Muskelgruppe auswählen", { exact: true }).click();
  await page.getByRole("button", { name: /Quadrizeps 75/ }).click();
  await page.getByText("75 / 100").waitFor();
  await page.getByRole("link", { name: /Kniebeuge ohne Gewicht/ }).click();
  await canvas.nth(1).waitFor();
  await click("Pause");
  await click("Wiederholen");
  await page.getByLabel("Geschwindigkeit").selectOption("0.5");
  await page.getByRole("button", { name: /2 · Bewegung/ }).click();
  await canvas
    .first()
    .screenshot({ path: process.env.TEMP + "/academy-pose.png" });
  const rect = await canvas.nth(1).boundingBox();
  await canvas
    .nth(1)
    .click({ position: { x: rect.width * 0.545, y: rect.height * 0.415 } });
  await page.getByText(/Rumpf · Nebenmuskel/).waitFor();
  await canvas
    .nth(1)
    .screenshot({ path: process.env.TEMP + "/academy-muscles.png" });
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "width " + width,
    );
  }
  for (const [action, target] of [
    ["Satz zu Training hinzufügen", "day"],
    ["Zum Trainingsplan hinzufügen", "plan"],
  ]) {
    await click(action);
    const form = page
      .locator("form")
      .filter({ has: page.locator("select[name=target]") });
    await form.locator("select").selectOption(target);
    await form.locator("[name=reps]").fill("8");
    if (target === "day") {
      await form.locator("[name=kg]").fill("10");
      await form.locator("[name=pair]").check();
    }
    if (target === "plan") await form.locator("[name=sets]").fill("3");
    await form.locator("button").click();
    await page.getByText("Gespeichert.", { exact: true }).first().waitFor();
  }
  assert.equal(posted[0].set_number, 4);
  assert.equal(posted[0].weight_kg, 20);
  assert.equal(posted[1].target_sets, 3);
  await page.goto(base + "/workouts");
  await page.setViewportSize({ width: 375, height: 840 });
  await page.getByText("Trainings suchen", { exact: false }).first().waitFor();
  await page.screenshot({ path: process.env.TEMP + "/ft-training-nav.png" });
  await click("+ Training erfassen");
  await page.getByLabel("Trainingstitel").fill("Testentwurf");
  await click("+ Satz hinzufügen");
  await page.locator("fieldset select").first().selectOption(x.id);
  await page
    .getByRole("button", { name: /Übungsvorschau · Kniebeuge/ })
    .click();
  const dialog = page.getByRole("dialog", { name: "Übungsvorschau" });
  await dialog.locator("canvas[data-ready]").nth(1).waitFor();
  await dialog.getByRole("button", { name: "Schließen" }).click();
  assert.equal(
    await page.getByLabel("Trainingstitel").inputValue(),
    "Testentwurf",
  );
  await page
    .getByRole("button", { name: /Übungsvorschau.*Übungssuche/ })
    .click();
  await dialog.locator("canvas[data-ready]").nth(1).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(await page.locator('img[src*="zone-"]').count(), 0);
  await page
    .getByRole("searchbox", { name: "Bereich suchen" })
    .fill("Erholung");
  await page.getByRole("link", { name: /3D · Belastung/ }).click();
  await page.locator("canvas[data-ready]").first().waitFor();
  await page.setViewportSize({ width: 320, height: 800 });
  await click("Mehr");
  await page.getByRole("searchbox", { name: "Bereich suchen" }).fill("Übung");
  await page.getByRole("link", { name: "Übungsvorschau" }).click();
  await page.waitForURL("**/exercises");
  assert.deepEqual(errors, []);
  console.log(
    "Academy WebGL, filters, exercise link, playback and append flows passed",
  );
} finally {
  await browser.close();
  await server.close();
}
