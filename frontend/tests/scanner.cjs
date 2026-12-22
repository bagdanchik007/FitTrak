// Browser smoke test against local Vite. All API traffic is intercepted.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const code = "4260070610493";
function encode() {
  const left = [
    "0001101",
    "0011001",
    "0010011",
    "0111101",
    "0100011",
    "0110001",
    "0101111",
    "0111011",
    "0110111",
    "0001011",
  ];
  const invert = (s) => s.replace(/[01]/g, (c) => (c === "1" ? "0" : "1"));
  // EAN-13 leading 4 selects LGLLGG.
  const first = Array.from(code.slice(1, 7), (n, i) =>
    "LGLLGG"[i] === "L" ? left[n] : [...invert(left[n])].reverse().join(""),
  ).join("");
  return (
    "101" +
    first +
    "01010" +
    Array.from(code.slice(7), (n) => invert(left[n])).join("") +
    "101"
  );
}
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const page = await browser.newPage({ viewport: { width: 320, height: 752 } });
  page.setDefaultTimeout(10000);
  let searches = 0;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.addInitScript((bits) => {
      localStorage.setItem("fittrack_access", "test-only");
      window.draw = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 480;
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 480, 240);
        ctx.fillStyle = "black";
        Array.from(bits, (b, i) => {
          if (b === "1") ctx.fillRect(50 + 4 * i, 40, 4, 160);
        });
        return canvas;
      };
      window.tracks = [];
      navigator.mediaDevices.getUserMedia = async () => {
        if (window.denied) throw new DOMException("denied", "NotAllowedError");
        const canvas = window.draw();
        const media = canvas.captureStream(10);
        window.tracks.push(...media.getTracks());
        window.source = canvas;
        return media;
      };
    }, encode());
    await page.route("**/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/foods/barcode/" + code)) {
        searches++;
        return route.fulfill({
          json: {
            id: "test",
            barcode: code,
            name: "Testprodukt",
            unit: "g",
            protein: 23,
            kcal: 120,
            carbs: 0,
            fat: 2.6,
          },
        });
      }
      if (path.includes("/daily/") && route.request().method() === "GET")
        return route.fulfill({
          json: {
            profile: null,
            meals: [],
            totals: { protein: 0, kcal: 0, fat: 0, carbs: 0 },
          },
        });
      errors.push(path);
      return route.abort();
    });
    await page.goto("http://localhost:5173/nutrition");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Barcode scannen");
    await page.getByText("Testprodukt").waitFor();
    assert.equal(searches, 1);
    assert.ok(
      await page.evaluate(
        () =>
          window.tracks.length > 0 &&
          window.tracks.every((t) => t.readyState === "ended"),
      ),
    );
    await click("Zurück zur Suche");
    await page.evaluate(() => (window.denied = true));
    await click("Barcode scannen");
    await page.getByText(/Kamerazugriff abgelehnt/).waitFor();
    assert.equal(
      await page
        .locator("dialog")
        .evaluate((d) => d.scrollWidth - d.clientWidth),
      0,
    );
    const image = await page.evaluate(
      () => window.draw().toDataURL().split(",")[1],
    );
    await page
      .locator("dialog input[type=file]")
      .setInputFiles({
        name: "ean.png",
        mimeType: "image/png",
        buffer: Buffer.from(image, "base64"),
      });
    await page.getByText("Testprodukt").waitFor();
    assert.equal(searches, 2);
    await click("Zurück zur Suche");
    await click("Barcode scannen");
    await click("Nummer eingeben");
    assert.equal(await page.locator("input[type=search]").count(), 1);
    assert.deepEqual(errors, []);
    console.log(
      "OK: live EAN, camera release, denied permission, photo, manual fallback, no automatic booking",
    );
  } catch (e) {
    console.error(
      errors,
      (await page.locator("body").innerText()).slice(0, 800),
    );
    throw e;
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
