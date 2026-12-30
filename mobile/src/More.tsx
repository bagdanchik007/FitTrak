import { LoadLab } from "./LoadLab";
import { useLanguage } from "./Language";
import type { MuscleReport } from "../../frontend/src/api/muscles";
import { MuscleOverview } from "./MuscleOverview";
import { Platform } from "react-native";
import { Push } from "./Push";
import React, { useState } from "react";
import {
  Button,
  Card,
  Choice,
  Field,
  Hint,
  Meter,
  Page,
  Row,
  T,
  date,
  fmt,
  number,
  today,
  useData,
} from "./ui";
import { de } from "./Training";

type Goal = {
  id: string;
  title: string;
  unit?: string;
  current_value: number | null;
  target_value: number | null;
  is_completed: boolean;
  is_overdue: boolean;
};
export function Goals() {
  const { t: tr } = useLanguage();

  const s = useData("goals", (c) => c.api<Goal[]>("/goals/with-progress"));
  const [title, name] = useState(""),
    [target, set] = useState(""),
    [unit, units] = useState(""),
    [values, edit] = useState<Record<string, string>>({});
  return (
    <Page s={s}>
      <Card title={tr("Neues Ziel")}>
        <Field
          label={tr("Ziel")}
          maxLength={150}
          value={title}
          onChangeText={name}
        />
        <Field
          numeric
          label={tr("Zielwert")}
          value={target}
          onChangeText={set}
        />
        <Field
          label={tr("Einheit")}
          value={unit}
          maxLength={40}
          onChangeText={units}
        />
        <Button
          primary
          label={tr("Ziel anlegen")}
          disabled={s.busy || !title.trim() || !target}
          press={() =>
            s.save(async () => {
              await s.api.api("/goals", "POST", {
                title: title.trim(),
                target_value: number(target, 0.01, 1e9),
                unit: unit.trim() || null,
                current_value: 0,
              });
              name("");
              set("");
              units("");
            })
          }
        />
      </Card>
      {s.data?.length === 0 && <Hint>{tr("Noch keine Ziele angelegt.")}</Hint>}
      {s.data?.map((g) => (
        <Card key={g.id} title={g.title}>
          {g.current_value != null && (
            <Meter
              label={tr("Stand")}
              value={g.current_value}
              unit={g.unit ?? ""}
              goal={g.target_value}
            />
          )}
          <Hint>
            {g.is_completed
              ? tr("Erreicht")
              : g.is_overdue
                ? tr("Termin überschritten")
                : tr("In Arbeit")}
          </Hint>
          {!g.is_completed && (
            <>
              <Field
                label={"" + tr("Neuer Stand") + " " + (g.unit ?? "")}
                numeric
                value={values[g.id] ?? ""}
                onChangeText={(v) => edit({ ...values, [g.id]: v })}
              />
              <Button
                label={tr("Stand speichern")}
                disabled={s.busy || !values[g.id]}
                press={() =>
                  s.save(() =>
                    s.api.api("/goals/" + g.id, "PATCH", {
                      current_value: number(values[g.id], 0, 1e9),
                    }),
                  )
                }
              />
            </>
          )}
          <Button
            disabled={s.busy}
            label={
              g.is_completed
                ? tr("Wieder öffnen")
                : tr("Als erreicht markieren")
            }
            press={() =>
              s.save(() =>
                s.api.api(
                  "/goals/" + g.id + (g.is_completed ? "/reopen" : "/complete"),
                  "POST",
                ),
              )
            }
          />
        </Card>
      ))}
    </Page>
  );
}
export function Weight() {
  const { t: tr } = useLanguage();

  const s = useData("weight", (c) =>
    c.api<
      { id: string; weight_kg: number; recorded_at: string; note?: string }[]
    >("/body-weights?limit=30"),
  );
  const [kg, set] = useState("");
  return (
    <Page s={s}>
      <Card title={date(today())}>
        <Field
          label={tr("Körpergewicht in kg")}
          numeric
          value={kg}
          onChangeText={set}
        />
        <Button
          primary
          label={tr("Gewicht speichern")}
          disabled={!kg || s.busy}
          press={() =>
            s.save(async () => {
              await s.api.api("/body-weights", "POST", {
                recorded_at: today(),
                weight_kg: number(kg, 0.1, 500),
              });
              set("");
            })
          }
        />
      </Card>
      {s.data && (
        <Card title={tr("Letzte Messungen")}>
          {!s.data.length && <Hint>{tr("Noch keine Messungen.")}</Hint>}
          {s.data.map((x) => (
            <Row key={x.id}>
              <Hint>{date(x.recorded_at)}</Hint>
              <T>{fmt(x.weight_kg)} kg</T>
              {!!x.note && <Hint>{x.note}</Hint>}
            </Row>
          ))}
        </Card>
      )}
    </Page>
  );
}
type Note = {
  id?: string;
  title: string;
  body: string;
  created_at: string;
  mood?: string;
};
function Notes({ journal = false }) {
  const { t: tr } = useLanguage();

  const path = journal ? "/journal?limit=30" : "/notifications";
  const s = useData(path, (c) => c.api<Note[]>(path));
  const [title, name] = useState(""),
    [body, write] = useState(""),
    [mood, feel] = useState("");
  return (
    <Page s={s}>
      {!journal && Platform.OS !== "web" && <Push />}
      {journal && (
        <Card title={tr("Neuer Eintrag")}>
          <Field
            label={tr("Titel")}
            maxLength={150}
            value={title}
            onChangeText={name}
          />
          <Field
            label={tr("Wie lief dein Tag?")}
            multiline
            value={body}
            onChangeText={write}
          />
          <Field
            label={tr("Stimmung (optional)")}
            maxLength={40}
            value={mood}
            onChangeText={feel}
          />
          <Button
            primary
            label={tr("Eintrag speichern")}
            disabled={s.busy || !title.trim() || !body.trim()}
            press={() =>
              s.save(async () => {
                await s.api.api("/journal", "POST", {
                  title: title.trim(),
                  body: body.trim(),
                  mood: mood.trim() || null,
                });
                name("");
                write("");
                feel("");
              })
            }
          />
        </Card>
      )}
      {s.data?.length === 0 && (
        <Hint>
          {journal ? tr("Noch keine Einträge.") : tr("Keine neuen Hinweise.")}
        </Hint>
      )}
      {s.data?.map((x, i) => (
        <Card key={x.id ?? i} title={x.title}>
          <Hint>
            {date(x.created_at)} {x.mood}
          </Hint>
          <T>{x.body}</T>
        </Card>
      ))}
    </Page>
  );
}
export function Journal() {
  return <Notes journal />;
}
export function Alerts() {
  return <Notes />;
}

export { Coach } from "./Coach";
type Analysis = MuscleReport & {
  interval: number;
  volume: Record<string, number>;
  strength: {
    id: string;
    name: string;
    estimated: Record<string, number>;
    reps: Record<string, number>;
  }[];
};
type RecordRow = {
  exercise_id: string;
  exercise_name: string;
  max_weight_kg: number | null;
  max_reps: number | null;
  estimated_1rm: number | null;
};
export function Progress() {
  const { t: tr } = useLanguage();

  const [period, choose] = useState("30 Tage"),
    [selected, select] = useState("");
  const s = useData("progress" + period, (c) =>
    Promise.all([
      c.api<Analysis>("/progress/analysis?days=" + parseInt(period, 10)),
      c.api<RecordRow[]>("/progress/personal-records"),
    ]),
  );
  const d = s.data?.[0],
    records = s.data?.[1];
  const top = d ? Math.max(...Object.values(d.volume)) : 0;
  const exercise = d?.strength.find((x) => x.id === selected) ?? d?.strength[0];
  return (
    <Page s={s}>
      <Choice
        values={[7, 30, 90, 365].map((n) => n + " " + tr("Tage"))}
        value={parseInt(period, 10) + " " + tr("Tage")}
        change={choose}
      />
      {d && (
        <>
          <LoadLab />
          <MuscleOverview days={parseInt(period, 10)} report={d} />
          <Card title={tr("Trainingsvolumen")}>
            {top > 0 ? (
              <>
                <Hint>
                  {tr("Ab dem angezeigten Datum, jeweils bis zu")} {d.interval}{" "}
                  {tr(
                    "Tag(en). Vergleich mit dem höchsten Volumen im Zeitraum.",
                  )}
                </Hint>
                {Object.entries(d.volume).map(([k, v]) => (
                  <Meter
                    key={k}
                    label={date(k)}
                    value={v}
                    goal={top}
                    unit="kg"
                  />
                ))}
              </>
            ) : (
              <Hint>{tr("Keine Gewichte im Zeitraum erfasst.")}</Hint>
            )}
          </Card>
          {exercise && (
            <Card title={tr("Kraftverlauf")}>
              <Row>
                {d.strength.map((x) => (
                  <Button
                    label={tr(de(x.name))}
                    key={x.id}
                    primary={x === exercise}
                    press={() => select(x.id)}
                  />
                ))}
              </Row>
              <Hint>
                {tr(
                  "Wiederholungen und geschätztes Maximalgewicht für eine Wiederholung",
                )}
              </Hint>
              {Object.entries(exercise.reps).map(([day, reps]) => (
                <T key={day}>
                  {date(day)} · {reps} {tr("Wdh.")}
                  {exercise.estimated[day] != null
                    ? " · " + fmt(exercise.estimated[day]) + " kg"
                    : ""}
                </T>
              ))}
            </Card>
          )}
        </>
      )}
      {records && (
        <Card title={tr("Bestleistungen seit Beginn")}>
          {!records.length && <Hint>{tr("Noch keine Bestleistungen.")}</Hint>}
          {records.map((x) => (
            <React.Fragment key={x.exercise_id}>
              <T>{tr(de(x.exercise_name))}</T>
              <Hint>
                {[
                  x.max_weight_kg != null ? fmt(x.max_weight_kg) + " kg" : "",
                  x.max_reps != null ? x.max_reps + " Wdh." : "",
                  x.estimated_1rm != null
                    ? "Maximum geschätzt " + fmt(x.estimated_1rm) + " kg"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Hint>
            </React.Fragment>
          ))}
        </Card>
      )}
    </Page>
  );
}
