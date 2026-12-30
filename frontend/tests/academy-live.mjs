// Run only with the ephemeral loopback PostgreSQL / FastAPI fixture.
import { chromium } from "playwright-core";
import { randomUUID } from "node:crypto";
import { preview } from "vite";
import assert from "node:assert/strict";
if (process.env.FITTRACK_ISOLATED_TEST !== "yes")
  throw Error("Requires disposable test database");
const api = "http://127.0.0.1:55684";
const server = await preview({
  preview: {
    host: "127.0.0.1",
    port: 46134,
    strictPort: true,
    proxy: { "/api": { target: api, changeOrigin: true } },
  },
});
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 900 },
  });
  page.setDefaultTimeout(45000);
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  const base = "http://127.0.0.1:46134";
  const email = randomUUID() + "@example.org",
    password = randomUUID() + "B!8";
  const path = api + "/api/v1";
  const reg = await page.request.post(path + "/auth/register", {
    data: { email, password, full_name: "Integration Test" },
  });
  assert.ok(reg.ok(), "register " + reg.status());
  const login = await page.request.post(path + "/auth/login", {
    form: { username: email, password },
  });
  assert.ok(login.ok());
  const { access_token } = await login.json();
  const headers = { Authorization: "Bearer " + access_token };
  const seed = await page.request.post(path + "/exercises/seed-defaults", {
    headers,
  });
  const list = await seed.json();
  assert.equal(list.length, 56);
  const bench = list.find((x) => x.name === "Bench Press");
  const workout = await page.request.post(path + "/workouts", {
    headers,
    data: {
      title: "Integration",
      performed_at: new Date().toISOString().slice(0, 10),
    },
  });
  const { id } = await workout.json();
  await page.goto(base);
  await page.evaluate(
    (token) => localStorage.setItem("fittrack_access", token),
    access_token,
  );
  await page.goto(base + "/exercises?exercise=" + bench.id);
  await page
    .getByRole("button", { name: "Satz zu Training hinzufügen" })
    .click();
  await page.locator("select[name=target]").selectOption(id);
  await page.locator("input[name=reps]").fill("10");
  await page.locator("input[name=kg]").fill("40");
  await page.locator("form button.action").click();
  await page.getByText("Gespeichert.", { exact: true }).first().waitFor();
  const data = await (
    await page.request.get(path + "/progress/muscle-load?days=7", { headers })
  ).json();
  assert.equal(data.muscles.find((m) => m.group === "chest").volume, 300);
  assert.equal(
    data.muscles.reduce((n, m) => n + (m.volume ?? 0), 0),
    400,
  );
  await page.goto(base + "/progress");
  await page
    .getByRole("button", { name: "+ 3D · Belastung & Erholung" })
    .click();
  await page.locator("canvas[data-ready]").first().waitFor();
  await page.getByText("300 kg", { exact: true }).first().waitFor();
  await page.getByText("Heute trainiert", { exact: true }).waitFor();
  await page.getByText("1 / 30", { exact: true }).waitFor();
  await page.goto(base + "/workouts");
  await page.setViewportSize({ width: 375, height: 840 });
  await page.getByText("Integration", { exact: true }).first().waitFor();
  await page.screenshot({ path: process.env.TEMP + "/ft-training.png" });
  await page.getByRole("button", { name: /Belastung & Erholung/ }).click();
  await page.locator("canvas[data-ready]").first().waitFor();
  await page.getByText("Muskelgruppe auswählen", { exact: true }).click();
  await page.getByRole("button", { name: /Trizeps [0-9]/ }).click();
  await page.getByText("Heute trainiert", { exact: true }).waitFor();
  await page.getByText("50 kg", { exact: true }).first().waitFor();
  await page.getByText("Sätze der letzten 7 Tage", { exact: true }).waitFor();
  console.log(
    "Browser -> API -> PostgreSQL -> 3D report: 400 kg, chest share 300 kg",
  );
} finally {
  await browser.close();
  await server.close();
}
