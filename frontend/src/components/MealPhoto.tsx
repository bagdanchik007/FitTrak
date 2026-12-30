import { useLanguage } from "./Language";
import { useState } from "react";
import { Camera } from "lucide-react";
import { apiFetch } from "../api/client";
import {
  changeIngredient,
  empty,
  fields,
  labels,
  meal,
  privacy,
  range,
  summary,
  type Estimate,
} from "../api/photo";
import type { Report } from "../pages/Daily";

export function MealPhoto({
  url,
  saved,
}: {
  url: string;
  saved: (r: Report) => void;
}) {
  const { t: tr, lang } = useLanguage();

  const [src, pick] = useState(""),
    [crop, cut] = useState(false),
    [context, note] = useState(""),
    [draft, set] = useState<Estimate>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [category, choose] = useState("Mittagessen");
  const body = meal(draft?.items ?? [], category);
  async function run(fn: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "Bitte erneut versuchen.");
    } finally {
      wait(false);
    }
  }
  async function load(file: File) {
    pick("");
    set(undefined);
    note("");
    if (
      file.size > 4194304 ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    )
      throw Error("JPEG, PNG oder WebP bis 4 MiB wählen.");
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    pick(data);
  }
  async function analyze() {
    const img = new Image();
    img.src = src;
    await img.decode();
    let w = img.naturalWidth,
      h = img.naturalHeight;
    if (crop) w = h = Math.min(w, h);
    const canvas = document.createElement("canvas"),
      scale = Math.min(1, 1280 / Math.max(w, h));
    canvas.width = w * scale;
    canvas.height = h * scale;
    canvas
      .getContext("2d")!
      .drawImage(
        img,
        (img.naturalWidth - w) / 2,
        (img.naturalHeight - h) / 2,
        w,
        h,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    set(
      await apiFetch<Estimate>("/ai/meal-photo", {
        method: "POST",
        body: JSON.stringify({
          image: canvas.toDataURL("image/jpeg", 0.85).split(",")[1],
          consent: true,
          lang,
          context,
        }),
      }),
    );
  }
  return (
    <details className="panel photo">
      <summary>
        <Camera size={22} /> {tr("Mahlzeit per Foto erfassen")}
      </summary>
      <fieldset disabled={busy} className="space-y-3 mt-4">
        <p>{tr(privacy)}</p>
        <input
          aria-label={tr("Foto auswählen")}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void run(() => load(f));
          }}
        />
        {src && (
          <>
            <img
              alt={tr("Vorschau der Mahlzeit")}
              className="rounded-2xl mx-auto max-h-72"
              style={
                crop
                  ? {
                      aspectRatio: "1",
                      objectFit: "cover",
                      width: "min(100%, 18rem)",
                    }
                  : {}
              }
              src={src}
            />
            <label>
              <input
                type="checkbox"
                checked={crop}
                onChange={() => {
                  cut(!crop);
                  set(undefined);
                }}
              />{" "}
              {tr("Quadratisch zuschneiden")}
            </label>
            {draft?.questions.map((q, i) => <p key={i}>{q}</p>)}
            <label>
              {tr("Ergänzungen zu Öl, Mengen und Zubereitung")}
              <input
                maxLength={400}
                value={context}
                onChange={(e) => note(e.target.value)}
              />
            </label>
            <button className="action" onClick={() => run(analyze)}>
              {tr("Zustimmen und")} {draft ? "" + tr("neu") + " " : ""}
              {tr("analysieren")}
            </button>
            <button
              onClick={() => {
                pick("");
                set(undefined);
                note("");
              }}
            >
              {tr("Verwerfen")}
            </button>
          </>
        )}
        {draft && (
          <>
            <p>
              {tr(
                "Schätzung · Nährwerte pro 100 g prüfen. Bei erneuter Analyse werden Änderungen ersetzt.",
              )}
            </p>
            {draft.items.map((x, i) => (
              <div className="photo-item" key={i}>
                <p>{range(x, lang)}</p>
                <div className="fields">
                  {fields.map((k) => (
                    <label key={k}>
                      {tr(labels[k])}
                      <input
                        value={x[k]}
                        inputMode={k === "name" ? "text" : "decimal"}
                        onChange={(e) =>
                          set({
                            ...draft,
                            items: draft.items.map((a, j) =>
                              i === j
                                ? changeIngredient(a, k, e.target.value)
                                : a,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
                <button
                  onClick={() =>
                    set({
                      ...draft,
                      items: draft.items.filter((_, j) => i !== j),
                    })
                  }
                >
                  {tr("Zutat entfernen")}
                </button>
              </div>
            ))}
            <button
              onClick={() =>
                set({ ...draft, items: [...draft.items, empty()] })
              }
            >
              {tr("+ Zutat ergänzen")}
            </button>
            <select
              aria-label={tr("Mahlzeit")}
              value={category}
              onChange={(e) => choose(e.target.value)}
            >
              {["Frühstück", "Mittagessen", "Abendessen", "Snack"].map((v) => (
                <option key={v} value={v}>
                  {tr(v)}
                </option>
              ))}
            </select>
            <p>{summary(body, draft.items, tr, lang)}</p>
            <button
              className="action"
              disabled={!body}
              onClick={() =>
                run(async () => {
                  saved(
                    await apiFetch<Report>(url + "/meals", {
                      method: "POST",
                      body: JSON.stringify({
                        ...body,
                        submission_id: draft.submission_id,
                      }),
                    }),
                  );
                  pick("");
                  note("");
                  set(undefined);
                  fail("Im Tagebuch gespeichert.");
                })
              }
            >
              {tr("Geprüft und im Tagebuch speichern")}
            </button>
          </>
        )}
      </fieldset>
      <p role="status">{busy ? tr("Wird verarbeitet …") : tr(error)}</p>
    </details>
  );
}
