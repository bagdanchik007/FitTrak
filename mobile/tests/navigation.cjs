// Run against an isolated API after exporting with https://fittrack.test/api/v1.
const { chromium } = require("../../frontend/node_modules/playwright-core");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../dist/web");
async function check() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const failures = [];
  try {
    for (const width of [320, 390, 768, 1200]) {
      const page = await browser.newPage({
        viewport: { width, height: 820 },
        hasTouch: true,
      });
      page.setDefaultTimeout(15000);
      page.on("pageerror", (e) => failures.push(e.name));
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (url.hostname !== "fittrack.test") return route.abort();
        if (url.pathname.startsWith("/api/v1/")) {
          const action = url.pathname.slice(7);
          if (
            req.method() !== "GET" &&
            !(
              process.env.FT_LIBRARY_TEST &&
              action.startsWith("/meal-templates")
            ) &&
            !["/auth/login", "/auth/logout"].includes(action) &&
            !(
              process.env.FT_WATER_TEST &&
              /^\/daily\/(water\/settings|[0-9-]+\/water(\/[a-f0-9-]+)?)$/.test(
                action,
              )
            )
          ) {
            failures.push("Blocked " + action);
            return route.abort();
          }
          const response = await route.fetch({
            url: "http://127.0.0.1:8019" + url.pathname + url.search,
            maxRedirects: 0,
          });
          if (!response.ok()) failures.push(action + " " + response.status());
          return route.fulfill({ response });
        }
        const file = path.resolve(
          root,
          "." + (url.pathname === "/" ? "/index.html" : url.pathname),
        );
        if (
          !file.startsWith(root + path.sep) ||
          !require("node:fs").existsSync(file)
        )
          return route.abort();
        return route.fulfill({ path: file });
      });
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).last().click();
      const visible = async (text) => {
        try {
          await page
            .getByText(text, { exact: true })
            .last()
            .waitFor({ state: "visible" });
        } catch {
          throw Error("Erwartete Anzeige fehlt: " + text);
        }
      };
      const verify = async () => {
        await page.waitForTimeout(300);
        assert.ok(
          await page.evaluate(
            () =>
              document.documentElement.scrollWidth <= window.innerWidth &&
              [...document.querySelectorAll("[role=button],input")].every(
                (e) => {
                  const r = e.getBoundingClientRect();
                  return (
                    !r.width ||
                    r.left >= innerWidth ||
                    r.right <= 0 ||
                    r.right <= innerWidth + 1
                  );
                },
              ),
          ),
          "Overflow " + width,
        );
        assert.deepEqual(failures, []);
      };
      const back = async () => {
        await page
          .locator('[aria-label$="back" i], [aria-label*="zurück" i]')
          .last()
          .click();
        await page.waitForTimeout(300);
      };
      const visit = async (name, text) => {
        await click(name);
        if (text) await visible(text);
        await verify();
      };
      try {
        await page.goto("https://fittrack.test/");
        await visible("Training planen");
        await verify();
        const picture = await page.getByTestId("welcome-team").boundingBox();
        assert.ok(
          picture &&
            Math.abs(picture.width / picture.height - 687 / 523) < 0.02,
        );
        if (process.env.FT_SCREEN_DIR) {
          await page.screenshot({
            path: path.join(
              process.env.FT_SCREEN_DIR,
              "app-intro-" + width + ".png",
            ),
          });
        }
        await click("Konto erstellen");
        await visible("Konto erstellen");
        await back();
        await click("Anmelden");
        await visible("Willkommen zurück");
        await click("Neues Konto erstellen");
        await visible("Konto erstellen");
        await click("Zur Anmeldung");
        await page
          .getByLabel("E-Mail", { exact: true })
          .fill(process.env.FT_TEST_MAIL);
        await page
          .getByLabel("Passwort", { exact: true })
          .fill(process.env.FT_TEST_PASS);
        await click("Anmelden");
        await visible("Wochenbericht");
        await verify();
        await click("Übersicht anpassen");
        await page
          .getByRole("button", { name: "Nach oben", exact: true })
          .last()
          .click();
        await page.waitForFunction(() =>
          Object.keys(localStorage).some(
            (k) =>
              k.endsWith(".order") &&
              JSON.parse(localStorage[k])[2] === "water",
          ),
        );
        await click("Reihenfolge zurücksetzen");
        await click("Übersicht anpassen");
        if (process.env.FT_WATER_TEST) {
          await click("Trinkverlauf & Ziel");
          await page.getByLabel("Trinkziel pro Tag (ml)").fill("1500");
          await page.getByLabel("Erinnerung ab (0–23 Uhr)").fill("0");
          await click("Trinkziel speichern");
          await visible("Einstellungen gespeichert.");
          await visible(
            "Trinkerinnerung · Möchtest du dein Wasserprotokoll ergänzen?",
          );
          await click("+ 250 ml");
          await visible("250 ml / 1.500 ml");
          if (process.env.FT_SCREEN_DIR) {
            await page
              .getByText("Wasser", { exact: true })
              .first()
              .evaluate((el) => el.scrollIntoView({ block: "start" }));
            await page.waitForTimeout(500);
            await page.screenshot({
              path: path.join(
                process.env.FT_SCREEN_DIR,
                "water-app-" + width + ".png",
              ),
            });
          }
          await verify();
          await click("Entfernen");
          await click("Löschen bestätigen");
          await visible("Eintrag gelöscht.");
          await visible("0 ml / 1.500 ml");
          await click("Vortag");
          await page
            .getByRole("button", { name: "Heute", exact: true })
            .waitFor();
          await visible("Noch keine Einträge.");
          await page.getByLabel("Eigene Menge (ml)").fill("325");
          await click("Wasser eintragen");
          await visible("325 ml / 1.500 ml");
          await click("Entfernen");
          await click("Löschen bestätigen");
          await visible("Eintrag gelöscht.");
          await visible("0 ml / 1.500 ml");
          await click("Heute");
          await visible("Heute · manuell");
          await click("Details schließen");
        }
        await click("Wochenbericht ausblenden");
        await click("Wochenbericht anzeigen");
        await visible("Wochenbericht");
        await visit("Training erfassen", "Neue Einheit");
        if (process.env.FT_TEST_CATALOG) {
          await page.getByLabel("Übungsname").fill("Bankdrücken");
          await click("Bankdrücken");
          await page.getByLabel("Wiederholungen", { exact: true }).fill("10");
          await page.getByLabel("Belastung (RPE 1–10)").fill("8");
          await click("Vorschlag starten");
          await click("+15 s");
          await verify();
          await click("Beenden");
        }
        await back();
        await visit("Ernährung", "Deine Tageswerte");
        if (width === 320 && process.env.FT_LIBRARY_TEST) {
          await click("Vorlagen & Favoriten +");
          await page.getByRole("button", { name: /Haferflocken/ }).click();
          await page.getByLabel("Vorlagenname").fill("Frühstück");
          await click("Vorlage speichern");
          await click("Als Favorit");
          await visible("Favorit entfernen");
          await page.getByRole("button", { name: /^Am .* eintragen/ }).click();
          await visible("Im Tagebuch eingetragen.");
          await verify();
        }
        await click("Manuell");
        await visible("Mahlzeit speichern");
        await back();
        await visit("Schritte", "Schritte speichern");
        await back();
        await visit("Training", "Training erfassen");
        for (const [name, text] of [
          ["Training erfassen", "Neue Einheit"],
          ["Übungen"],
          ["Pläne", "Trainingsplan erstellen"],
          ["Live"],
        ]) {
          await visit(name, text);
          if (name === "Übungen" && process.env.FT_TEST_CATALOG) {
            await visit(
              "Bankdrücken · Brust · Langhantel",
              "Technik · Fortgeschritten",
            );
            await click("Zur Liste");
          }
          await back();
        }
        await back();
        for (const name of [
          "Fortschritt",
          "Ziele",
          "Tagebuch",
          "Körpergewicht",
          "Hinweise",
          "Coach",
        ]) {
          await visit(name);
          if (name === "Fortschritt") {
            if (process.env.FT_MUSCLE_TEST) {
              const map = page.locator('img[src*="zone-chest."]').last();
              await map.waitFor({ state: "attached" });
              const box = await map.locator("..").boundingBox();
              assert.ok(box);
              await page.touchscreen.tap(
                box.x + (box.width * 326) / 480,
                box.y + (box.height * 80) / 260,
              );
              await visible("Rücken · Gestern trainiert");
            } else await click("Rücken");
            await page
              .getByText(/^Rücken · /)
              .last()
              .waitFor();
            await verify();
            await click("Beine");
            await page
              .getByText(/^Beine · /)
              .last()
              .waitFor();
            await click("7 Tage");
            await click("Brust");
            await page
              .getByText(/^Brust · /)
              .last()
              .waitFor();
            if (process.env.FT_MUSCLE_TEST)
              await visible("Brust · Heute trainiert");
            if (process.env.FT_SCREEN_DIR)
              await page.screenshot({
                path: path.join(
                  process.env.FT_SCREEN_DIR,
                  "muscles-app-" + width + ".png",
                ),
              });
          }
          if (name === "Coach") {
            await click("Hell");
            await click("Dunkel");
            await page.getByLabel("Nachricht").fill("Test");
            await visible("Senden");
          }
          await back();
        }
        await visit("Profil", "Fitnessuhr");
        await click("Abmelden");
        await visible("Training planen");
        await verify();
        console.log(width, "OK");
      } catch (e) {
        console.error(
          failures,
          e.message.split("\n")[0],
          await page.getByRole("heading").allTextContents(),
        );
        throw Error("Navigation " + width);
      } finally {
        await page.unrouteAll({ behavior: "wait" });
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
