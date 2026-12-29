import { Rest } from "./Rest";
import React, { useEffect, useState, useRef } from "react";
import { Image, Linking, Platform, View } from "react-native";
import {
  useRoute,
  useIsFocused,
  type RouteProp,
} from "@react-navigation/native";
import type { Client } from "./client";
import {
  Button,
  Card,
  Choice,
  Field,
  Hint,
  Page,
  Row,
  T,
  date,
  fmt,
  number,
  today,
  useApi,
  useData,
} from "./ui";
import { useNav, type Routes } from "./routes";
import { pictures } from "./pictures";

type Exercise = {
  id: string;
  name: string;
  equipment: string;
  muscle_group: string;
  description: string;
  guide?: {
    steps?: string[];
    mistake: string;
    correction: string;
    level: string;
    safety: string;
    secondary: string;
    image?: string;
    license?: string;
    source?: string;
    author?: string;
  };
};
type SetItem = { id: string; kg: string; reps: string; rpe: string };
type Plan = {
  name: string;
  id: string;
  items: {
    exercise_id: string;
    target_reps: number | null;
    target_sets: number;
    sort_order: number;
  }[];
};
type Workout = {
  id: string;
  title: string;
  performed_at: string;
  total_volume_kg: number;
  sets: {
    exercise_id: string;
    reps: number;
    weight_kg: number | null;
    rpe: number | null;
  }[];
};
const equipment: Record<string, string> = {
  bodyweight: "Körpergewicht",
  dumbbell: "Kurzhantel",
  barbell: "Langhantel",
  cable: "Kabelzug",
  machine: "Gerät",
  band: "Widerstandsband",
};
const names: Record<string, string> = {
  ...equipment,
  chest: "Brust",
  back: "Rücken",
  legs: "Beine",
  core: "Rumpf",
  shoulders: "Schultern",
  biceps: "Bizeps",
  triceps: "Trizeps",
  "Bench Press": "Bankdrücken",
  Squat: "Kniebeuge",
  Deadlift: "Kreuzheben",
  "Barbell Row": "Langhantelrudern",
  "Overhead Press": "Schulterdrücken",
  "Pull-Up": "Klimmzug",
  "Dumbbell Curl": "Kurzhantelbeugen",
  "Tricep Pushdown": "Trizepsdrücken",
};
export const de = (n?: string) => (n ? (names[n] ?? n) : "Ohne Angabe");
async function catalog(c: Client) {
  const list: Exercise[] = [];
  for (;;) {
    const page = await c.api<{ items: Exercise[]; total: number }>(
      "/exercises?limit=100&skip=" + list.length,
    );
    list.push(...page.items);
    if (!page.items.length || list.length >= page.total) return list;
  }
}
const title = (x: Exercise) => de(x.name);
export function Exercises() {
  const nav = useNav(),
    s = useData("catalog", catalog);
  const [q, type] = useState(""),
    [muscle, filter] = useState("Alle"),
    [gear, choose] = useState("Alle"),
    [id, open] = useState("");
  const all = s.data ?? [],
    x = all.find((i) => i.id === id);
  const shown = all.filter(
    (i) =>
      (muscle === "Alle" || de(i.muscle_group) === muscle) &&
      (gear === "Alle" || de(i.equipment) === gear) &&
      [title(i), i.name, de(i.muscle_group), de(i.equipment)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const alt = x
    ? all.filter(
        (i) =>
          i.id !== id &&
          i.muscle_group === x.muscle_group &&
          (gear === "Alle" || de(i.equipment) === gear),
      )
    : [];
  return (
    <Page s={s}>
      {s.data &&
        (x ? (
          <Card title={title(x)}>
            <Button label="Zur Liste" press={() => open("")} />
            {x.guide?.image && pictures[x.guide.image] && (
              <>
                <Image
                  accessibilityLabel={title(x)}
                  source={pictures[x.guide.image]}
                  resizeMode="contain"
                  style={{
                    width: "100%",
                    height: 190,
                    backgroundColor: "white",
                    borderRadius: 12,
                  }}
                />
                <Hint>{x.guide.author} via wger · CC BY-SA 3.0</Hint>
                <Row>
                  <Button
                    label="Original"
                    press={() => Linking.openURL(x.guide!.source!)}
                  />
                  <Button
                    label="Lizenz"
                    press={() => Linking.openURL(x.guide!.license!)}
                  />
                </Row>
              </>
            )}
            <T>
              {de(x.muscle_group)} · {de(x.equipment)}
            </T>
            <Hint>{x.guide?.secondary}</Hint>
            {pictures["/exercises/zone-" + x.muscle_group + ".png"] && (
              <Image
                accessibilityLabel={"Muskelregion · " + de(x.muscle_group)}
                source={pictures["/exercises/zone-" + x.muscle_group + ".png"]}
                resizeMode="contain"
                style={{ width: "100%", height: 154 }}
              />
            )}
            {x.guide?.steps && (
              <Card title={"Technik · " + x.guide.level}>
                <Hint>Orientierung · Fachprüfung ausstehend</Hint>
                {x.guide.steps.map((v, i) => (
                  <T key={i}>
                    {["01 Start", "02 Bewegung", "03 Abschluss"][i]} · {v}
                  </T>
                ))}
                <T>
                  {x.guide.mistake}? {x.guide.correction}
                </T>
                <Hint>{x.guide.safety}</Hint>
              </Card>
            )}
            <T>{x.description || "Keine Beschreibung vorhanden."}</T>
            <Button
              primary
              label="Training starten"
              press={() =>
                nav.navigate("Protokoll", {
                  title: title(x),
                  sets: [{ id: x.id, reps: "" }],
                })
              }
            />
            <Hint>Alternativen nach Ausrüstung</Hint>
            <Choice
              values={["Alle", ...Object.values(equipment)]}
              value={gear}
              change={choose}
            />
            {!alt.length && <Hint>Keine passenden Alternativen.</Hint>}
            {alt.map((i) => (
              <Button
                key={i.id}
                label={title(i) + " · " + de(i.equipment)}
                press={() => open(i.id)}
              />
            ))}
          </Card>
        ) : (
          <>
            <Card>
              <Field label="Übung suchen" value={q} onChangeText={type} />
              <Hint>Muskelgruppe</Hint>
              <Choice
                values={[
                  "Alle",
                  ...new Set(all.map((i) => de(i.muscle_group))),
                ]}
                value={muscle}
                change={filter}
              />
              <Hint>Ausrüstung</Hint>
              <Choice
                values={["Alle", ...Object.values(equipment)]}
                value={gear}
                change={choose}
              />
              <Button
                label="Standardübungen ergänzen"
                press={() =>
                  s.save(() => s.api.api("/exercises/seed-defaults", "POST"))
                }
              />
            </Card>
            {!shown.length && (
              <Hint>
                Keine Treffer. Prüfe die Filter oder ergänze Standardübungen.
              </Hint>
            )}
            {shown.map((i) => (
              <Button
                key={i.id}
                label={
                  title(i) +
                  " · " +
                  de(i.muscle_group) +
                  " · " +
                  de(i.equipment)
                }
                press={() => open(i.id)}
              />
            ))}
          </>
        ))}
    </Page>
  );
}
export function Plans() {
  const nav = useNav(),
    s = useData("plans", (c) =>
      Promise.all([
        catalog(c),
        c.api<Plan[]>("/templates"),
        c.api<Record<string, string>>("/templates/progression"),
      ]),
    );
  const [goal, choose] = useState("Muskelaufbau"),
    [level, experience] = useState("Einstieg"),
    [days, count] = useState("3"),
    [gear, equip] = useState(["bodyweight"]);
  const name = (id: string) => de(s.data?.[0].find((x) => x.id === id)?.name);
  return (
    <Page s={s}>
      <Card title="Trainingsplan erstellen">
        <Choice
          values={["Muskelaufbau", "Kraft", "Kraftausdauer"]}
          value={goal}
          change={choose}
        />
        <Choice
          values={["Einstieg", "Geübt", "Fortgeschritten"]}
          value={level}
          change={experience}
        />
        <Field
          label="Tage pro Woche"
          numeric
          value={days}
          onChangeText={count}
        />
        <Hint>Ausrüstung · Mehrfachauswahl</Hint>
        <Row>
          {Object.entries(equipment).map(([k, label]) => (
            <Button
              key={k}
              label={label}
              primary={gear.includes(k)}
              press={() =>
                equip(
                  gear.includes(k) ? gear.filter((y) => y !== k) : [...gear, k],
                )
              }
            />
          ))}
        </Row>
        <Button
          primary
          label="Erstellen und speichern"
          disabled={s.busy || !gear.length}
          press={() =>
            s.save(() =>
              s.api.api("/templates/generate", "POST", {
                goal,
                level,
                days: number(days, 1, 7),
                equipment: gear,
              }),
            )
          }
        />
        <Button
          label="Übungskatalog öffnen"
          press={() => nav.navigate("Übungen")}
        />
      </Card>
      {s.data && !s.data[1].length && <Hint>Noch keine Pläne.</Hint>}
      {s.data?.[1].map((p) => (
        <Card key={p.id} title={p.name}>
          {p.items.map((i) => (
            <View key={i.sort_order}>
              <T>
                {name(i.exercise_id)} · {i.target_sets} ×{" "}
                {i.target_reps ?? "offen"}
              </T>
              <Hint>{s.data?.[2][i.exercise_id]}</Hint>
            </View>
          ))}
          <Button
            label="Plan starten"
            press={() =>
              nav.push("Protokoll", {
                title: p.name,
                sets: p.items.flatMap((i) =>
                  Array.from({ length: i.target_sets }, () => ({
                    id: i.exercise_id,
                    reps: String(i.target_reps ?? ""),
                  })),
                ),
              })
            }
          />
        </Card>
      ))}
    </Page>
  );
}
export function Workouts() {
  const nav = useNav();
  const s = useData("workouts", (c) =>
    Promise.all([catalog(c), c.api<Workout[]>("/workouts?limit=30")]),
  );
  const [id, show] = useState("");
  return (
    <Page s={s}>
      <Button
        label="Training erfassen"
        primary
        press={() => nav.push("Protokoll")}
      />
      <Row>
        {(["Übungen", "Pläne", "Live"] as const).map((v) => (
          <Button key={v} label={v} press={() => nav.navigate(v)} />
        ))}
      </Row>
      {s.data && !s.data[1].length && <Hint>Noch keine Trainings.</Hint>}
      {s.data?.[1].map((w) => (
        <Card title={w.title} key={w.id}>
          <Hint>
            {date(w.performed_at)} · {fmt(w.total_volume_kg ?? 0)} kg Volumen
          </Hint>
          <Button
            label={w.sets.length + " Sätze"}
            press={() => show(id === w.id ? "" : w.id)}
          />
          {w.id === id &&
            w.sets.map((x, i) => (
              <T key={i}>
                {de(s.data?.[0].find((y) => x.exercise_id === y.id)?.name)} ·{" "}
                {x.reps} Wdh. ·{" "}
                {x.weight_kg == null ? "ohne Last" : fmt(x.weight_kg) + " kg"}
                {x.rpe ? " · Belastung " + fmt(x.rpe) : ""}
              </T>
            ))}
        </Card>
      ))}
    </Page>
  );
}
export function Log() {
  const nav = useNav(),
    init = useRoute<RouteProp<Routes, "Protokoll">>().params;
  const s = useData("catalog", catalog);
  const advice = useData("progression", (c) =>
    c.api<Record<string, string>>("/templates/progression"),
  );
  const [name, set] = useState(init?.title ?? ""),
    [duration, minutes] = useState(""),
    [day, when] = useState(today),
    [q, type] = useState("");
  const [sets, edit] = useState<SetItem[]>(
    () => init?.sets.map((x) => ({ ...x, kg: "", rpe: "" })) ?? [],
  );
  const [done, saved] = useState(false);
  const shown = s.data
    ?.filter((x) => title(x).toLowerCase().includes(q.toLowerCase()))
    .slice(0, 8);
  function update(i: number, patch: Partial<SetItem>) {
    edit(sets.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  }
  return (
    <Page s={s}>
      {done ? (
        <Button
          label="Zum Trainingsverlauf"
          press={() => nav.popTo("Training")}
        />
      ) : (
        <>
          <Card title="Neue Einheit">
            <Field label="Titel" value={name} onChangeText={set} />
            <Field label="Datum (JJJJ-MM-TT)" value={day} onChangeText={when} />
            <Field
              label="Dauer in Minuten"
              numeric
              value={duration}
              onChangeText={minutes}
            />
          </Card>
          {sets.map((x, i) => (
            <Card
              key={i}
              title={
                i + 1 + ". " + de(s.data?.find((e) => e.id === x.id)?.name)
              }
            >
              {!sets.slice(0, i).some((previous) => previous.id === x.id) && (
                <Hint>
                  {advice.loading
                    ? "Verlauf wird geladen …"
                    : advice.error
                      ? "Trainingshinweis nicht verfügbar."
                      : (advice.data?.[x.id] ??
                        "Noch kein vorheriger Satz für diese Übung.")}
                </Hint>
              )}
              <Field
                numeric
                label="Wiederholungen"
                value={x.reps}
                onChangeText={(reps) => update(i, { reps })}
              />
              <Field
                numeric
                label="Zusatzgewicht (kg)"
                value={x.kg}
                onChangeText={(kg) => update(i, { kg })}
              />
              <Field
                numeric
                label="Belastung (RPE 1–10)"
                value={x.rpe}
                onChangeText={(rpe) => update(i, { rpe })}
              />
              <Row>
                <Button
                  label="Satz kopieren"
                  press={() => edit([...sets, x])}
                />
                <Button
                  label="Entfernen"
                  press={() => edit(sets.filter((_, j) => i !== j))}
                />
              </Row>
            </Card>
          ))}
          {sets.length > 0 && <Rest sets={sets} />}
          <Card title="Satz hinzufügen">
            <Field label="Übungsname" value={q} onChangeText={type} />
            <Row>
              {shown?.map((x) => (
                <Button
                  key={x.id}
                  label={title(x)}
                  press={() => {
                    edit([...sets, { id: x.id, reps: "", kg: "", rpe: "" }]);
                    if (!name) set(title(x));
                  }}
                />
              ))}
            </Row>
            {!shown?.length && (
              <Button
                label="Übungskatalog öffnen"
                press={() => nav.navigate("Übungen")}
              />
            )}
          </Card>
          <Button
            primary
            disabled={s.busy || !sets.length || !name.trim()}
            label="Training speichern"
            press={async () => {
              if (
                await s.run(
                  () =>
                    s.api.api("/workouts", "POST", {
                      title: name.trim(),
                      performed_at: day,
                      duration_minutes: duration
                        ? number(duration, 1, 600)
                        : null,
                      sets: sets.map((x, i) => ({
                        set_number: i + 1,
                        exercise_id: x.id,
                        reps: number(x.reps, 1),
                        weight_kg: x.kg ? number(x.kg) : null,
                        rpe: x.rpe ? number(x.rpe, 1, 10) : null,
                      })),
                    }),
                  "Training gespeichert.",
                )
              )
                saved(true);
            }}
          />
        </>
      )}
    </Page>
  );
}
type Snapshot = {
  set_count: number;
  last_event: string;
  exercise_name?: string;
};
export function Live() {
  const api = useApi(),
    focused = useIsFocused();
  const socket = useRef<WebSocket | null>(null);
  const [status, change] = useState("Bereit"),
    [session, set] = useState<Snapshot>(),
    [exercise, type] = useState("");
  const [attempt, start] = useState(0);
  useEffect(() => {
    if (!focused || !attempt) return;
    let active = true;
    api
      .live()
      .then(({ url, headers }) => {
        if (!active) return;
        if (Platform.OS === "web")
          throw Error("Live-Training in der nativen App öffnen.");
        // React Native accepts handshake headers as its third argument.
        const NativeSocket = WebSocket as unknown as new (
          url: string,
          protocols: undefined,
          options: { headers: typeof headers },
        ) => WebSocket;
        const ws = new NativeSocket(url, undefined, { headers });
        socket.current = ws;
        ws.onopen = () => {
          if (active) change("Verbunden");
        };
        ws.onclose = () => {
          if (active) change("Verbindung getrennt");
        };
        ws.onmessage = (e) => {
          if (!active) return;
          try {
            const data = JSON.parse(String(e.data));
            if (data.session) set(data.session);
            if (data.session?.last_event === "ended") {
              active = false;
              change("Beendet");
              ws.close();
            }
          } catch {
            change("Fehlerhafte Antwort");
            ws.close();
          }
        };
      })
      .catch((e) => {
        if (active) change(e instanceof Error ? e.message : "Offline");
      });
    return () => {
      active = false;
      socket.current?.close();
      socket.current = null;
    };
  }, [attempt, api, focused]);
  function send(event: string) {
    if (socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(
        JSON.stringify({ event, exercise_name: exercise.trim() }),
      );
    else change("Verbindung getrennt");
  }
  return (
    <Page>
      <Card title="Live-Training">
        <T>{status}</T>
        {status === "Verbunden" ? (
          <>
            <Field label="Übung" value={exercise} onChangeText={type} />
            <Button
              primary
              label="Satz zählen"
              disabled={!exercise.trim()}
              press={() => send("set_logged")}
            />
            <Button label="Training beenden" press={() => send("ended")} />
          </>
        ) : (
          <Button
            label="Verbinden"
            press={() => {
              change("Verbinde …");
              start((x) => x + 1);
            }}
          />
        )}
        <T>
          {session?.set_count ?? 0} Sätze ·{" "}
          {session?.exercise_name ?? "Keine Übung"}
        </T>
        <Hint>
          Live-Zähler für die aktuelle Sitzung. Dauerhaft speicherst du deine
          Sätze im Trainingsprotokoll.
        </Hint>
      </Card>
    </Page>
  );
}
