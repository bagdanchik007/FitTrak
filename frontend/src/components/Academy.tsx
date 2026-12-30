import { Suspense, useState, type ReactNode } from "react";
import { useResource, send } from "../hooks/useResource";
import { apiFetch } from "../api/client";
import { type Exercise } from "../api/exercises";
import { names } from "../api/load";
import { useLanguage } from "./Language";
import { Feedback } from "./Feedback";
import { Viewer } from "./MuscleLab";

// Each clip must be self-contained, locally licensed and specific to the stable guide.
const clips = new Map<
  string,
  { src: string; phases: number[]; credit: string }
>([
  [
    "Kniebeuge ohne Gewicht",
    {
      src: "/movements.glb#Squat",
      phases: [0, 0.5, 0.999],
      credit: "KinemIQ · CC0 · FitTrack",
    },
  ],
  [
    "Wadenheben",
    {
      src: "/movements.glb#CalfRaise",
      phases: [0, 0.5, 0.999],
      credit: "KinemIQ · CC0 · FitTrack",
    },
  ],
]);
function Demo({ x, children }: { x: Exercise; children: ReactNode }) {
  const { t } = useLanguage();
  const [speed, rate] = useState(1),
    [running, play] = useState(true),
    [seek, jump] = useState(0);
  const clip = clips.get(x.muscles?.movement ?? "");
  const [step, phase] = useState(0);
  if (!clip)
    return (
      <div className="space-y-2">
        <p className="muted">{t("Keine geprüfte 3D-Bewegung verfügbar.")}</p>
        {x.guide?.image ? (
          children
        ) : (
          <img
            className="h-28 mx-auto"
            src="/exercises/fallback.svg"
            alt={t("Übung ohne Abbildung")}
          />
        )}
        {x.guide?.steps && (
          <>
            <div className="row">
              {x.guide.steps.map((_, i) => (
                <button
                  type="button"
                  className={step === i ? "action" : "secondary"}
                  key={i}
                  onClick={() => phase(i)}
                >
                  {t(["01 Start", "02 Bewegung", "03 Abschluss"][i])}
                </button>
              ))}
            </div>
            <p aria-live="polite">{t(x.guide.steps[step])}</p>
          </>
        )}
      </div>
    );
  return (
    <>
      <Viewer
        t={t}
        clip={clip.src}
        colors={{}}
        active=""
        onSelect={() => {}}
        speed={speed}
        running={running}
        seek={seek}
      />
      <p className="muted">
        {t("Orientierung · Prüfung durch Fachpersonal ausstehend")} ·{" "}
        {clip.credit}
      </p>
      <div className="row">
        <button className="action" onClick={() => play(!running)}>
          {t(running ? "Pause" : "Abspielen")}
        </button>
        <button
          className="secondary"
          onClick={() => {
            jump((v) => (v === 0 ? Number.EPSILON : 0));
            play(true);
          }}
        >
          {t("Wiederholen")}
        </button>
        <select
          aria-label={t("Geschwindigkeit")}
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.25, 0.5, 1, 1.5].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
        {clip.phases.map((v, i) => (
          <button
            key={i}
            className="secondary"
            onClick={() => {
              play(false);
              jump((old) => (old === v ? v + Number.EPSILON : v));
            }}
          >
            {i + 1} · {t(x.guide?.steps?.[i])}
          </button>
        ))}
      </div>
    </>
  );
}
export function Academy({ x, children }: { x: Exercise; children: ReactNode }) {
  const { t } = useLanguage();
  const [active, select] = useState("");
  const { primary = [], secondary = [] } = x.muscles ?? {};
  const colors = Object.fromEntries([
    ...primary.map((k) => [k, "#ff6b00"]),
    ...secondary.map((k) => [k, "#38bdf8"]),
  ]);
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Suspense fallback={t("Wird geladen …")}>
        <Demo x={x}>{children}</Demo>
        <Viewer t={t} colors={colors} active={active} onSelect={select} />
      </Suspense>
      {!primary.length && <p>{t("Ohne Zuordnung")}</p>}
      {!x.muscles?.movement && primary.length > 0 && (
        <p>{t("Grobe Zuordnung nach Muskelgruppe")}</p>
      )}
      {[primary, secondary].map((group, i) =>
        group.length ? (
          <div key={i} className="row">
            <b>{t(i ? "Nebenmuskel" : "Hauptmuskel")}</b>
            {group.map((k) => (
              <button
                type="button"
                key={k}
                className="secondary"
                style={{ borderColor: colors[k] }}
                aria-pressed={active === k}
                onClick={() => select(active === k ? "" : k)}
              >
                {t(names[k])}
              </button>
            ))}
          </div>
        ) : null,
      )}
      {active && (
        <p aria-live="polite">
          {t(names[active])} ·{" "}
          {t(
            primary.includes(active)
              ? "Hauptmuskel"
              : secondary.includes(active)
                ? "Nebenmuskel"
                : "Ohne Zuordnung",
          )}
        </p>
      )}
    </div>
  );
}
type Target = {
  id: string;
  title?: string;
  name?: string;
  performed_at?: string;
  sets?: { set_number: number }[];
};
export function Attach({ id }: { id: string }) {
  const { t } = useLanguage();
  const [mode, change] = useState(""),
    [page, move] = useState(0);
  return (
    <section className="panel">
      <div className="row">
        {["workouts", "templates"].map((k) => (
          <button
            className={mode === k ? "action" : "secondary"}
            key={k}
            onClick={() => {
              change(k === mode ? "" : k);
              move(0);
            }}
          >
            {t(
              k === "workouts"
                ? "Satz zu Training hinzufügen"
                : "Zum Trainingsplan hinzufügen",
            )}
          </button>
        ))}
      </div>
      {mode && <TargetForm key={mode + page} {...{ mode, id, page, move }} />}
    </section>
  );
}
function TargetForm({
  id,
  mode,
  page,
  move,
}: {
  id: string;
  mode: string;
  page: number;
  move: (p: number) => void;
}) {
  const { t } = useLanguage();
  const plan = mode === "templates";
  const s = useResource(() =>
    apiFetch<Target[]>(
      "/" + mode + (plan ? "" : "?limit=20&skip=" + page * 20),
    ),
  );
  return (
    <>
      <Feedback state={s} />
      {s.data?.length === 0 && <p>{t("Keine Einträge.")}</p>}
      {!!s.data?.length && (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const item = s.data!.find((x) => x.id === f.get("target"))!;
            const reps = Number(f.get("reps"));
            const payload = plan
              ? { target_sets: Number(f.get("sets")), target_reps: reps }
              : {
                  set_number:
                    Math.max(0, ...item.sets!.map((x) => x.set_number)) + 1,
                  reps,
                  weight_kg: f.get("kg")
                    ? Number(f.get("kg")) * (f.has("pair") ? 2 : 1)
                    : null,
                  body_load_kg: f.get("body") ? Number(f.get("body")) : null,
                  assistance_kg: f.get("assist")
                    ? Number(f.get("assist"))
                    : null,
                  rpe: f.get("rpe") ? Number(f.get("rpe")) : null,
                };
            await s.act(
              () =>
                send(
                  "/" + mode + "/" + item.id + (plan ? "/items" : "/sets"),
                  "POST",
                  { ...payload, exercise_id: id },
                ),
              "Gespeichert.",
            );
          }}
        >
          <label>
            {t(plan ? "Trainingsplan" : "Training")}
            <select name="target" required defaultValue="">
              <option disabled value="">
                {t("Bitte wählen")}
              </option>
              {s.data.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.performed_at} {v.title ?? v.name}
                </option>
              ))}
            </select>
          </label>
          <div className="fields">
            <label>
              {t("Wiederholungen")}
              <input type="number" required min={1} name="reps" />
            </label>
            {plan ? (
              <label>
                {t("Sätze")}
                <input type="number" required min={1} max={20} name="sets" />
              </label>
            ) : (
              <>
                <label>
                  {t("Zusatzgewicht (kg)")}
                  <input name="kg" type="number" step="any" min={0} />
                </label>
                <label>
                  <input name="pair" type="checkbox" />{" "}
                  {t("Zwei gleiche Hanteln · kg pro Hand")}
                </label>
                <label>
                  {t("Bewegter Körpergewichtsanteil (kg)")}
                  <input
                    type="number"
                    step="any"
                    min={0.01}
                    max={500}
                    name="body"
                  />
                </label>
                <label>
                  {t("Unterstützung (kg)")}
                  <input
                    type="number"
                    step="any"
                    min={0}
                    max={500}
                    name="assist"
                  />
                </label>
                <p>
                  {t(
                    "Unbekannte Lasten leer lassen. Einseitige Sätze pro Seite erfassen.",
                  )}
                </p>
                <label>
                  RPE
                  <input name="rpe" type="number" step=".5" min={1} max={10} />
                </label>
              </>
            )}
          </div>
          <button
            className="action"
            disabled={s.saving || s.pending || !!s.notice}
          >
            {t("Speichern")}
          </button>
        </form>
      )}
      {!plan && (
        <div className="row">
          {page > 0 && (
            <button className="secondary" onClick={() => move(page - 1)}>
              {t("Zurück")}
            </button>
          )}
          {s.data?.length === 20 && (
            <button className="secondary" onClick={() => move(page + 1)}>
              {t("Weiter")}
            </button>
          )}
        </div>
      )}
    </>
  );
}
