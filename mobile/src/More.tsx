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
  const s = useData("goals", (c) => c.api<Goal[]>("/goals/with-progress"));
  const [title, name] = useState(""),
    [target, set] = useState(""),
    [unit, units] = useState(""),
    [values, edit] = useState<Record<string, string>>({});
  return (
    <Page s={s}>
      <Card title="Neues Ziel">
        <Field label="Ziel" maxLength={150} value={title} onChangeText={name} />
        <Field numeric label="Zielwert" value={target} onChangeText={set} />
        <Field
          label="Einheit"
          value={unit}
          maxLength={40}
          onChangeText={units}
        />
        <Button
          primary
          label="Ziel anlegen"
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
      {s.data?.length === 0 && <Hint>Noch keine Ziele angelegt.</Hint>}
      {s.data?.map((g) => (
        <Card key={g.id} title={g.title}>
          {g.current_value != null && (
            <Meter
              label="Stand"
              value={g.current_value}
              unit={g.unit ?? ""}
              goal={g.target_value}
            />
          )}
          <Hint>
            {g.is_completed
              ? "Erreicht"
              : g.is_overdue
                ? "Termin überschritten"
                : "In Arbeit"}
          </Hint>
          {!g.is_completed && (
            <>
              <Field
                label={"Neuer Stand " + (g.unit ?? "")}
                numeric
                value={values[g.id] ?? ""}
                onChangeText={(v) => edit({ ...values, [g.id]: v })}
              />
              <Button
                label="Stand speichern"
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
            label={g.is_completed ? "Wieder öffnen" : "Als erreicht markieren"}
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
          label="Körpergewicht in kg"
          numeric
          value={kg}
          onChangeText={set}
        />
        <Button
          primary
          label="Gewicht speichern"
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
        <Card title="Letzte Messungen">
          {!s.data.length && <Hint>Noch keine Messungen.</Hint>}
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
  const path = journal ? "/journal?limit=30" : "/notifications";
  const s = useData(path, (c) => c.api<Note[]>(path));
  const [title, name] = useState(""),
    [body, write] = useState(""),
    [mood, feel] = useState("");
  return (
    <Page s={s}>
      {!journal && Platform.OS !== "web" && <Push />}
      {journal && (
        <Card title="Neuer Eintrag">
          <Field
            label="Titel"
            maxLength={150}
            value={title}
            onChangeText={name}
          />
          <Field
            label="Wie lief dein Tag?"
            multiline
            value={body}
            onChangeText={write}
          />
          <Field
            label="Stimmung (optional)"
            maxLength={40}
            value={mood}
            onChangeText={feel}
          />
          <Button
            primary
            label="Eintrag speichern"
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
          {journal ? "Noch keine Einträge." : "Keine neuen Hinweise."}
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
type Analysis = {
  interval: number;
  volume: Record<string, number>;
  muscles: {
    group: string;
    sets: number;
    rest_days: number;
    volume: number;
    exercises: string[];
  }[];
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
        values={["7 Tage", "30 Tage", "90 Tage", "365 Tage"]}
        value={period}
        change={choose}
      />
      {d && (
        <>
          <Card title="Trainingsvolumen">
            {top > 0 ? (
              <>
                <Hint>
                  Ab dem angezeigten Datum, jeweils bis zu {d.interval} Tag(en).
                  Vergleich mit dem höchsten Volumen im Zeitraum.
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
              <Hint>Keine Gewichte im Zeitraum erfasst.</Hint>
            )}
          </Card>
          <Card title="Muskelgruppen">
            <Hint>
              Ruhetage seit dem letzten Training dienen als Orientierung.
            </Hint>
            {!d.muscles.length && <Hint>Noch keine Sätze im Zeitraum.</Hint>}
            {d.muscles.map((m) => (
              <React.Fragment key={m.group}>
                <T>
                  {de(m.group)} · {m.sets} Sätze · {fmt(m.volume)} kg
                </T>
                <Hint>
                  {m.rest_days} Ruhetage ·{" "}
                  {m.exercises.map((v) => de(v)).join(", ")}
                </Hint>
              </React.Fragment>
            ))}
          </Card>
          {exercise && (
            <Card title="Kraftverlauf">
              <Row>
                {d.strength.map((x) => (
                  <Button
                    label={de(x.name)}
                    key={x.id}
                    primary={x === exercise}
                    press={() => select(x.id)}
                  />
                ))}
              </Row>
              <Hint>
                Wiederholungen und geschätztes Maximalgewicht für eine
                Wiederholung
              </Hint>
              {Object.entries(exercise.reps).map(([day, reps]) => (
                <T key={day}>
                  {date(day)} · {reps} Wdh.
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
        <Card title="Bestleistungen seit Beginn">
          {!records.length && <Hint>Noch keine Bestleistungen.</Hint>}
          {records.map((x) => (
            <React.Fragment key={x.exercise_id}>
              <T>{de(x.exercise_name)}</T>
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
