import {MealLibrary} from "./MealLibrary";
import {MealPhoto} from "./MealPhoto";
import { Devices, sources } from "./Devices";
import React, { useState, useRef } from "react";
import { Alert, Image, Linking, Platform, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useIsFocused } from "@react-navigation/native";
import {
  Button,
  Card,
  Choice,
  Field,
  Feedback,
  Hint,
  Meter,
  Page,
  Row,
  T,
  date,
  fmt,
  number,
  today,
  useAction,
  useApi,
  useData,
} from "./ui";

const labels = {
  kcal: "Kalorien",
  protein: "Eiweiß",
  carbs: "Kohlenhydrate",
  fat: "Fett",
};
type Key = keyof typeof labels;
const keys = Object.keys(labels) as Key[];
type Values = Record<Key, number>;
type Profile = Values & {
  height: number;
  weight: number;
  steps: number;
  sex: string;
  activity: string;
  age: number;
};
type Report = {
  profile: Profile | null;
  estimate: number | null;
  remaining: number | null;
  distance: number | null;
  activity_kcal: number | null;
  log: {
    steps: number;
    stride_cm: number;
    source: string;
    synced_at: string | null;
    distance_m: number | null;
    active_kcal: number | null;
  } | null;
  totals: Values;
  meals: (Values & {
    id: string;
    name: string;
    meal_type: string;
    quantity: number;
    quantity_unit: string;
  })[];
};
type Food = {
  id: string;
  version: string;
  name: string;
  barcode: string;
  image_url?: string;
  brand?: string;
  unit: string;
  warning?: string;
  confirm_unit: boolean;
} & Record<Key, number | null>;
type Save = (
  task: () => Promise<unknown>,
  message?: string,
) => Promise<boolean>;
function Day({ steps = false }: { steps?: boolean }) {
  const [day, set] = useState(today);
  const path = "/daily/" + day;
  const s = useData(path, (c) => c.api<Report>(path));
  function shift(delta: number) {
    const d = new Date(day + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + delta);
    set(d.toISOString().slice(0, 10));
  }
  return (
    <Page s={s}>
      <Row>
        <Button label="Vortag" press={() => shift(-1)} />
        <T>{date(day)}</T>
        <Button
          label="Weiter"
          disabled={day >= today()}
          press={() => shift(1)}
        />
      </Row>
      {s.data && (
        <Entries key={day} steps={steps} d={s.data} path={path} save={s.save} />
      )}
      {steps && <Devices day={day} reload={s.reload} />}
    </Page>
  );
}
export function Nutrition() {
  return <Day />;
}
export function Steps() {
  return <Day steps />;
}
function Entries({
  steps,
  d,
  path,
  save,
}: {
  steps: boolean;
  d: Report;
  path: string;
  save: Save;
}) {
  const api = useApi(),
    p = d.profile;
  const [count, change] = useState(String(d.log?.steps ?? "")),
    [stride, length] = useState(String(d.log?.stride_cm ?? 75));
  const [name, set] = useState(""),
    [category, choose] = useState("Frühstück");
  const [manual, toggle] = useState(false),
    [values, edit] = useState<Record<string, string>>({});
  const [expanded, expand] = useState(!p);
  function post(body: object) {
    return api.api(path + "/meals", "POST", body);
  }
  return (
    <>
      {steps ? (
        <Card title="Schritte & Distanz">
          {d.log ? (
            <>
              <Meter
                label={sources[d.log.source]}
                value={d.log.steps}
                goal={p?.steps}
              />
              <T>
                {fmt(d.distance!)} km{" "}
                {d.log.distance_m == null ? "geschätzt" : "übernommen"}
              </T>
              {d.activity_kcal != null && (
                <Hint>
                  Aktivität · {fmt(d.activity_kcal)} kcal{" "}
                  {d.log.active_kcal == null ? "geschätzt" : "übernommen"}
                </Hint>
              )}
              {!!d.log.synced_at && (
                <Hint>
                  Synchronisiert am{" "}
                  {new Date(d.log.synced_at).toLocaleString("de-DE")}
                </Hint>
              )}
            </>
          ) : (
            <Hint>Noch keine Schritte eingetragen.</Hint>
          )}
          <Field
            numeric
            label="Tagessumme"
            value={count}
            onChangeText={change}
          />
          <Field
            numeric
            label="Schrittlänge (cm)"
            value={stride}
            onChangeText={length}
          />
          <Hint>
            75 cm sind ein Startwert. Speichern ersetzt die Tagessumme.
          </Hint>
          <Button
            primary
            label="Schritte speichern"
            press={() =>
              save(() =>
                api.api(path + "/steps", "PUT", {
                  steps: number(count, 0, 200000),
                  stride_cm: number(stride, 10, 200),
                }),
              )
            }
          />
        </Card>
      ) : (
        <>
          <Card title="Deine Tageswerte">
            {keys.map((k) => (
              <Meter
                key={k}
                label={labels[k]}
                value={d.totals[k]}
                unit={k === "kcal" ? "kcal" : "g"}
                goal={p?.[k] ?? (k === "kcal" ? d.estimate : null)}
              />
            ))}
            {d.remaining != null && (
              <Hint>
                {fmt(Math.abs(d.remaining))} kcal{" "}
                {d.remaining < 0 ? "über Ziel" : "übrig"} ·{" "}
                {p?.kcal ? "eigenes Ziel" : "Ziel geschätzt"}
              </Hint>
            )}
          </Card>
          <MealLibrary meals={d.meals} day={path.slice(7)} save={save}/>
          <Card title="Mahlzeit hinzufügen">
            <Choice
              values={["Frühstück", "Mittagessen", "Abendessen", "Snack"]}
              value={category}
              change={choose}
            />
            <Row>
              <Button
                label="Produktsuche"
                primary={!manual}
                press={() => toggle(false)}
              />
              <Button
                label="Manuell"
                primary={manual}
                press={() => toggle(true)}
              />
            </Row>
            {manual ? (
              <>
                <Field label="Bezeichnung" value={name} onChangeText={set} />
                {keys.map((k) => (
                  <Field
                    numeric
                    key={k}
                    label={labels[k] + (k === "kcal" ? " (kcal)" : " (g)")}
                    value={values[k] ?? ""}
                    onChangeText={(v) => edit({ ...values, [k]: v })}
                  />
                ))}
                <Button
                  primary
                  label="Mahlzeit speichern"
                  disabled={!name.trim()}
                  press={async () => {
                    if (
                      await save(() =>
                        post({
                          name: name.trim(),
                          meal_type: category,
                          ...Object.fromEntries(
                            keys.map((k) => [k, number(values[k] ?? "")]),
                          ),
                        }),
                      )
                    ) {
                      set("");
                      edit({});
                    }
                  }}
                />
              </>
            ) : (
              <Search save={save} post={post} category={category} />
            )}
          </Card>
          <MealPhoto category={category} save={(body)=>save(()=>post(body))}/>
<Card title="Ernährungstagebuch">
            {!d.meals.length && <Hint>Noch keine Mahlzeiten.</Hint>}
            {d.meals.map((m) => (
              <View key={m.id} style={{ gap: 6 }}>
                <T>
                  {m.name} · {fmt(m.kcal)} kcal
                </T>
                <Hint>
                  {m.meal_type} ·{" "}
                  {m.quantity
                    ? fmt(m.quantity) +
                      " " +
                      m.quantity_unit +
                      " · Open Food Facts"
                    : "Manuell"}
                </Hint>
                <Button
                  label="Entfernen"
                  press={() =>
                    Alert.alert("Mahlzeit entfernen?", m.name, [
                      { text: "Abbrechen" },
                      {
                        text: "Entfernen",
                        style: "destructive",
                        onPress: () => {
                          void save(
                            () => api.api(path + "/meals/" + m.id, "DELETE"),
                            "Entfernt.",
                          );
                        },
                      },
                    ])
                  }
                />
              </View>
            ))}
          </Card>
        </>
      )}
      <Button label="Tagesziele und Profil" press={() => expand(!expanded)} />
      {expanded && (
        <Targets
          profile={p}
          save={(body) => save(() => api.api(path + "/profile", "PUT", body))}
        />
      )}
    </>
  );
}
function Targets({
  profile: p,
  save,
}: {
  profile: Profile | null;
  save: (body: object) => Promise<boolean>;
}) {
  const names = {
    weight: "Gewicht (kg)",
    height: "Größe (cm)",
    age: "Alter",
    steps: "Schritte",
    kcal: "Kalorien (leer für Schätzung)",
    protein: "Eiweiß (g)",
    carbs: "Kohlenhydrate (g)",
    fat: "Fett (g)",
  };
  const [draft, set] = useState<Record<string, string>>({});
  const [sex, sexSet] = useState(
    p?.sex === "m" ? "Männlich" : p?.sex === "w" ? "Weiblich" : "",
  );
  const levels = ["Gering", "Mittel", "Hoch"],
    codes = ["low", "medium", "high"];
  const [activity, level] = useState(
    levels[codes.indexOf(p?.activity ?? "")] ?? "",
  );
  const fields = Object.keys(names) as (keyof typeof names)[];
  const val = (k: keyof typeof names) => draft[k] ?? String(p?.[k] ?? "");
  return (
    <Card title="Tagesziele für alle Tage">
      <Hint>Profil für die Schätzung des Kalorienbedarfs</Hint>
      <Choice values={["Männlich", "Weiblich"]} value={sex} change={sexSet} />
      <Hint>Aktivität</Hint>
      <Choice values={levels} value={activity} change={level} />
      {fields.map((k) => (
        <Field
          key={k}
          numeric
          label={names[k]}
          value={val(k)}
          onChangeText={(v) => set({ ...draft, [k]: v })}
        />
      ))}
      <Button
        primary
        label="Ziele speichern"
        disabled={
          !sex || !activity || fields.some((k) => k !== "kcal" && !val(k))
        }
        press={() =>
          save({
            ...Object.fromEntries(
              fields.map((k) => [
                k,
                val(k) ? Number(val(k).replace(",", ".")) : null,
              ]),
            ),
            sex: sex === "Männlich" ? "m" : "w",
            activity: codes[levels.indexOf(activity)],
          })
        }
      />
    </Card>
  );
}
function Search({
  save,
  post,
  category,
}: {
  save: Save;
  post: (body: object) => Promise<unknown>;
  category: string;
}) {
  const c = useApi(),
    s = useAction(),
    focused = useIsFocused();
  const [q, type] = useState(""),
    [hits, result] = useState<Food[]>(),
    [item, pick] = useState<Food>(),
    [qty, amount] = useState("100");
  const [permission, request] = useCameraPermissions(),
    [scanning, scan] = useState(false),
    lock = useRef(false);
  const [confirm, check] = useState(false);
  const n = Number(qty.replace(",", "."));
  function find(code?: string) {
    void s.run(async () => {
      check(false);
      amount("100");
      if (code) {
        type(code);
        pick(await c.api<Food>("/foods/barcode/" + code));
      } else
        result(
          await c.api<Food[]>(
            "/foods/search?q=" + encodeURIComponent(q.trim()),
          ),
        );
    });
  }
  return (
    <>
      <Feedback s={s} />
      {!item ? (
        <>
          <Field
            label="Name oder Barcode"
            value={q}
            onChangeText={(v) => {
              type(v);
              result(undefined);
            }}
          />
          <Row>
            <Button
              label="Suchen"
              primary
              disabled={q.trim().length < 2 || s.busy}
              press={() =>
                find(
                  /^(?:\d{8}|\d{12,14})$/.test(q.trim()) ? q.trim() : undefined,
                )
              }
            />
            {Platform.OS !== "web" && (
              <Button
                label={scanning ? "Scanner schließen" : "Barcode scannen"}
                disabled={s.busy}
                press={() =>
                  s.run(async () => {
                    if (scanning) {
                      scan(false);
                      return;
                    }
                    if (!permission?.granted && !(await request()).granted)
                      throw Error("Kamera gesperrt. Bitte gib die Nummer ein.");
                    lock.current = false;
                    scan(true);
                  })
                }
              />
            )}
          </Row>
          {scanning && focused && (
            <CameraView
              style={{ height: 210 }}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ["ean13", "ean8", "upc_a"],
              }}
              onBarcodeScanned={({ data }) => {
                if (lock.current || !/^\d{8,14}$/.test(data)) return;
                lock.current = true;
                scan(false);
                find(data);
              }}
            />
          )}
          {hits?.length === 0 && <Hint>Keine Produkte gefunden.</Hint>}
          {hits?.map((p) => (
            <Button
              key={p.barcode}
              disabled={s.busy}
              label={[
                p.name,
                p.brand,
                p.kcal != null
                  ? fmt(p.kcal) + " kcal je 100 " + (p.unit ?? "?")
                  : "kcal unbekannt",
              ]
                .filter(Boolean)
                .join(" · ")}
              press={() => find(p.barcode)}
            />
          ))}
        </>
      ) : (
        <>
          <T>
            {item.name} · {item.brand}
          </T>
          {item.image_url && (
            <Image
              accessibilityLabel={item.name}
              source={{ uri: item.image_url }}
              resizeMode="contain"
              style={{ height: 120 }}
            />
          )}
          {item.warning ? (
            <Hint>{item.warning}</Hint>
          ) : (
            <>
              <Field
                numeric
                label={"Menge (" + item.unit + ")"}
                value={qty}
                onChangeText={amount}
              />
              {keys.map((k) => (
                <T key={k}>
                  {labels[k]} ·{" "}
                  {n > 0 && item[k] != null
                    ? fmt(
                        Math.round(
                          ((item[k]! * n) / 100 + 1e-10) *
                            (k === "kcal" ? 1 : 100),
                        ) / (k === "kcal" ? 1 : 100),
                      )
                    : "–"}{" "}
                  {k === "kcal" ? "kcal" : "g"}
                </T>
              ))}
              {item.confirm_unit && (
                <Button
                  label="Auf der Packung je 100 ml bestätigt"
                  primary={confirm}
                  press={() => check(!confirm)}
                />
              )}
              <Button
                primary
                label="Portion übernehmen"
                disabled={
                  !(n > 0 && n <= 10000) || (item.confirm_unit && !confirm)
                }
                press={async () => {
                  if (
                    await save(() =>
                      post({
                        food_id: item.id,
                        version: item.version,
                        confirmed: confirm,
                        quantity: n,
                        quantity_unit: item.unit,
                        meal_type: category,
                      }),
                    )
                  ) {
                    pick(undefined);
                    type("");
                    result(undefined);
                  }
                }}
              />
            </>
          )}
          <Button label="Zur Suche" press={() => pick(undefined)} />
        </>
      )}
      <Hint>Daten von Open Food Facts · ODbL · Bilder CC BY-SA</Hint>
      <Button
        label="Quelle und Lizenz"
        press={() =>
          Linking.openURL("https://world.openfoodfacts.org/terms-of-use")
        }
      />
    </>
  );
}
