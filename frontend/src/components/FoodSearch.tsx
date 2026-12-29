import { useLanguage } from "./Language";
import { useEffect, useRef, useState } from "react";
import { Barcode, Search, ShoppingBasket, ScanBarcode } from "lucide-react";
import { BarcodeScanner } from "./BarcodeScanner";
import { apiFetch } from "../api/client";
import { displayNutrient } from "../lib/foodPortion";
import type { Report } from "../pages/Daily";

const labels = {
  kcal: "Kalorien",
  protein: "Eiweiß",
  carbs: "Kohlenhydrate",
  fat: "Fett",
  saturated: "Gesättigte Fettsäuren",
  sugar: "Zucker",
  fiber: "Ballaststoffe",
  salt: "Salz",
};
type Key = keyof typeof labels;
type Product = Record<Key, number | null> & {
  name: string;
  barcode: string;
  brand: string | null;
  image_url: string | null;
  unit: "g" | "ml" | null;
  warning: string | null;
  confirm_unit: boolean;
};
type Food = Product & { id: string; version: string };
const keys = Object.keys(labels) as Key[];
const fmt = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 5 });
function amount(p: Product, key: Key, quantity?: number) {
  return displayNutrient(p[key], key === "kcal", quantity);
}
export function Category({ optional = false }: { optional?: boolean }) {
  const { t: tr } = useLanguage();

  return (
    <label>
      {tr("Mahlzeit")}
      <select name="meal_type" required={!optional} defaultValue="">
        {optional ? (
          <option value="">{tr("Ohne Kategorie")}</option>
        ) : (
          <option value="" disabled>
            {tr("Bitte wählen")}
          </option>
        )}
        {["Frühstück", "Mittagessen", "Abendessen", "Snack"].map((x) => (
          <option key={x} value={x}>
            {tr(x)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Photo({ p }: { p: Product }) {
  const [failed, hide] = useState(false);
  return p.image_url && !failed ? (
    <img
      loading="lazy"
      referrerPolicy="no-referrer"
      alt=""
      className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain"
      src={p.image_url}
      onError={() => hide(true)}
    />
  ) : (
    <ShoppingBasket aria-hidden className="shrink-0 text-slate-400" size={36} />
  );
}
export function FoodSearch({
  url,
  busy,
  wait,
  saved,
}: {
  url: string;
  busy: boolean;
  wait: (b: boolean) => void;
  saved: (r: Report) => void;
}) {
  const { t: tr } = useLanguage();

  const [barcode, mode] = useState(false);
  const [scanning, scan] = useState(false);
  const [query, type] = useState("");
  const [results, list] = useState<Product[]>();
  const [food, select] = useState<Food>();
  const [error, fail] = useState("");
  const [loading, load] = useState(false);
  const [quantity, change] = useState("100");
  const [notice, notify] = useState("");
  const timer = useRef<number>();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (food) heading.current?.scrollIntoView({ block: "start" });
  }, [food]);
  function reset() {
    fail("");
    notify("");
    list(undefined);
    select(undefined);
  }
  async function find(code?: string) {
    heading.current?.scrollIntoView({ block: "start" });
    fail("");
    notify("");
    load(true);
    try {
      if (code) {
        select(await apiFetch<Food>("/foods/barcode/" + code));
        change("100");
      } else
        list(
          await apiFetch<Product[]>(
            "/foods/search?q=" + encodeURIComponent(query.trim()),
          ),
        );
    } catch (e) {
      fail(e instanceof Error ? e.message : "Suche fehlgeschlagen.");
    } finally {
      load(false);
    }
  }
  const qty = Number(quantity);
  return (
    <section className="panel">
      <h2 ref={heading}>{tr("Lebensmittel suchen")}</h2>
      {scanning && (
        <BarcodeScanner
          close={() => scan(false)}
          found={(code) => {
            scan(false);
            type(code);
            void find(code);
          }}
        />
      )}
      {!food && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (loading || busy) return;
            const q = query.trim();
            if (
              barcode ? !/^(?:[0-9]{8}|[0-9]{12,14})$/.test(q) : q.length < 2
            ) {
              fail(
                barcode
                  ? "Bitte 8, 12, 13 oder 14 Ziffern eingeben."
                  : "Bitte mindestens zwei Zeichen eingeben.",
              );
              return;
            }
            reset();
            load(true);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(
              () => find(barcode ? q : undefined),
              350,
            );
          }}
        >
          <fieldset disabled={busy || loading} className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {[false, true].map((b) => (
                <button
                  type="button"
                  key={String(b)}
                  className={
                    (b === barcode ? "action" : "secondary") + " gap-2"
                  }
                  aria-pressed={b === barcode}
                  onClick={() => {
                    mode(b);
                    type("");
                    reset();
                  }}
                >
                  {b ? <Barcode size={17} /> : <Search size={17} />}
                  {b ? tr("Barcode") : tr("Produktname")}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="secondary w-full gap-2 text-brand-500"
              onClick={() => {
                reset();
                mode(true);
                type("");
                scan(true);
              }}
            >
              <ScanBarcode size={20} />
              {tr("Barcode scannen")}
            </button>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex-1 basis-52">
                {barcode ? tr("Barcode (EAN)") : tr("Name oder Marke")}
                <input
                  type="search"
                  inputMode={barcode ? "numeric" : "search"}
                  maxLength={barcode ? 14 : 100}
                  placeholder={
                    barcode
                      ? tr("Ziffern der Verpackung")
                      : tr("z. B. Haferflocken")
                  }
                  value={query}
                  onChange={(e) => {
                    type(e.target.value);
                    reset();
                  }}
                  required
                />
              </label>
              <button className="action">{tr("Suchen")}</button>
            </div>
          </fieldset>
        </form>
      )}
      <p className="muted text-xs">
        {tr("Daten von")}{" "}
        <a
          className="underline"
          href="https://world.openfoodfacts.org/"
          target="_blank"
          rel="noreferrer"
        >
          {tr("Open Food Facts")}
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          href="https://opendatacommons.org/licenses/odbl/1-0/"
        >
          ODbL
        </a>{" "}
        ·{" "}
        <a
          className="underline"
          href="https://world.openfoodfacts.org/terms-of-use"
        >
          {tr("Bilder CC BY-SA")}
        </a>
        {tr(
          ". Angaben mit der Verpackung abgleichen. „k. A.“ bedeutet fehlende Angabe.",
        )}
      </p>
      {error && (
        <p role="alert" className="text-rose-300">
          {tr(error)}
        </p>
      )}
      <p className="empty:hidden text-brand-500" role="status">
        {loading ? tr("Produktdaten werden geladen …") : tr(notice)}
      </p>
      {!food &&
        results &&
        (!results.length ? (
          <p>
            {tr(
              "Keine Treffer. Versuche eine andere Schreibweise oder den Barcode.",
            )}
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {results.map((p) => (
              <button
                key={p.barcode}
                type="button"
                disabled={loading || busy}
                className="flex items-center gap-3 rounded-xl border border-slate-700 p-3 text-left hover:border-brand-500"
                onClick={() => find(p.barcode)}
              >
                <Photo p={p} />
                <span className="min-w-0 text-sm">
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {p.brand || tr("Marke unbekannt")}
                  </span>
                  <span className="block text-brand-500">
                    {amount(p, "kcal")} ·{" "}
                    {p.unit
                      ? "" +
                        tr("je 100") +
                        " " +
                        p.unit +
                        (p.confirm_unit ? "?" : "")
                      : tr("Basis unklar")}
                  </span>
                  <span className="block text-xs leading-5 text-slate-300">
                    {keys
                      .slice(1, 4)
                      .map((k) => tr(labels[k]) + " " + amount(p, k))
                      .join(" · ")}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ))}
      {food && (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || food.warning) return;
            const form = new FormData(e.currentTarget);
            wait(true);
            fail("");
            try {
              const report = await apiFetch<Report>(url + "/meals", {
                method: "POST",
                body: JSON.stringify({
                  food_id: food.id,
                  version: food.version,
                  quantity: qty,
                  quantity_unit: food.unit,
                  meal_type: form.get("meal_type"),
                  confirmed: form.has("confirmed"),
                }),
              });
              saved(report);
              reset();
              type("");
              notify(
                food.name + " gespeichert · " + fmt(qty) + " " + food.unit,
              );
              heading.current?.scrollIntoView({ block: "start" });
            } catch (e) {
              heading.current?.scrollIntoView({ block: "start" });
              fail(
                e instanceof Error ? e.message : "Speichern fehlgeschlagen.",
              );
            } finally {
              wait(false);
            }
          }}
        >
          <div className="row">
            <div className="flex min-w-0 items-center gap-3">
              <Photo p={food} />
              <div className="min-w-0">
                <h3 className="font-bold">{food.name}</h3>
                <span className="muted">{food.brand}</span>
                <a
                  className="text-sm text-brand-500 underline"
                  href={
                    "https://world.openfoodfacts.org/product/" + food.barcode
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {tr("Produktseite ·")} {food.barcode}
                </a>
              </div>
            </div>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                select(undefined);
                fail("");
              }}
            >
              {tr("Zurück zur Suche")}
            </button>
          </div>
          {food.warning ? (
            <p role="alert" className="text-amber-300">
              {tr(food.warning)}
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                {tr("Menge (")}
                {food.unit})
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="10000"
                  inputMode="decimal"
                  required
                  value={quantity}
                  onChange={(e) => change(e.target.value)}
                />
              </label>
              <Category />
            </div>
          )}
          {food.confirm_unit && !food.warning && (
            <label className="!flex items-center gap-2">
              <input
                className="!w-5 shrink-0"
                type="checkbox"
                name="confirmed"
                required
              />
              {tr(
                "Die Datenquelle nennt Gramm bei einer Flüssigkeit. Ich habe auf der Packung geprüft, dass diese Werte für 100 ml gelten.",
              )}
            </label>
          )}
          <div className="text-sm" aria-live="polite">
            <div className="grid grid-cols-3 gap-1 pb-2 text-right text-slate-400">
              <span className="text-left">{tr("Nährwert")}</span>
              <span>
                {food.unit
                  ? "100 " + food.unit + (food.confirm_unit ? "?" : "")
                  : tr("Basis unklar")}
              </span>
              <span>
                {qty > 0 && food.unit && !food.warning
                  ? fmt(qty) + " " + food.unit
                  : tr("Portion")}
              </span>
            </div>
            {keys.map((k) => (
              <div
                key={k}
                className="grid grid-cols-3 gap-1 border-t border-slate-800 py-2 text-right"
              >
                <span className="text-left">{tr(labels[k])}</span>
                <span>{amount(food, k)}</span>
                <strong className="text-brand-500">
                  {food.warning ? "–" : amount(food, k, qty)}
                </strong>
              </div>
            ))}
          </div>
          {!food.warning && (
            <button className="action w-full" disabled={busy}>
              {busy
                ? tr("Wird gespeichert …")
                : tr("Portion ins Tagebuch übernehmen")}
            </button>
          )}
        </form>
      )}
    </section>
  );
}
