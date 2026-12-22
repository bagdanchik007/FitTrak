import { synchronize } from "./src/activity";
import React, { useEffect, useMemo, useState } from "react";
import { AppState, ActivityIndicator, Text, View } from "react-native";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { session, setupOnDevice, savedServer, serverKey } from "./src/session";
import { checkIphoneServer } from "./src/client";
import * as SecureStore from "expo-secure-store";
import {
  Button,
  Card,
  Field,
  Hint,
  Meter,
  Page,
  Row,
  Session,
  T,
  date,
  fmt,
  mint,
  styles,
  today,
  useAction,
  useApi,
  useData,
} from "./src/ui";
import { useNav, type Routes } from "./src/routes";
import { Steps, Nutrition } from "./src/Daily";
import { Workouts, Exercises, Plans, Log, Live } from "./src/Training";
import { Progress, Goals, Weight, Journal, Alerts, Coach } from "./src/More";

const Stack = createNativeStackNavigator<Routes>();
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#090f19",
    card: "#121d2b",
    primary: mint,
    border: "#243247",
  },
};
function Login({ server, reset }: { server: string; reset: () => void }) {
  const api = useApi(),
    s = useAction();
  const [email, mail] = useState(""),
    [password, pass] = useState(""),
    [name, change] = useState(""),
    [register, mode] = useState(false);
  return (
    <SafeAreaView edges={["top"]} style={styles.flex}>
      <Page>
        <View style={{ paddingVertical: 36, gap: 12 }}>
          <Text style={{ color: mint, fontSize: 38, fontWeight: "900" }}>
            FitTrack
          </Text>
          <T>Training, Ernährung und Fortschritt</T>
        </View>
        <Card title={register ? "Konto erstellen" : "Willkommen zurück"}>
          {!!server && (
            <>
              <Hint>{server}</Hint>
              <Button
                label="Server wechseln"
                disabled={s.busy}
                press={() =>
                  s.run(async () => {
                    await api.logout();
                    await SecureStore.deleteItemAsync(serverKey);
                    reset();
                  })
                }
              />
            </>
          )}
          {register && (
            <Field label="Name" value={name} onChangeText={change} />
          )}
          <Field
            label="E-Mail"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={mail}
          />
          <Field
            label="Passwort"
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={pass}
          />
          {!!s.error && (
            <Text accessibilityRole="alert" style={{ color: "#ffacb7" }}>
              {s.error}
            </Text>
          )}
          <Button
            primary
            disabled={s.busy || !email.trim() || !password}
            label={
              s.busy ? "Bitte warten …" : register ? "Registrieren" : "Anmelden"
            }
            press={() =>
              s.run(() =>
                api.login(
                  email.trim(),
                  password,
                  register ? name.trim() : undefined,
                ),
              )
            }
          />
          <Button
            disabled={s.busy}
            label={register ? "Zur Anmeldung" : "Neues Konto erstellen"}
            press={() => mode(!register)}
          />
        </Card>
      </Page>
    </SafeAreaView>
  );
}
type Week = {
  from_date: string;
  to_date: string;
  workouts: number;
  total_volume_kg: number;
  total_sets: number;
  total_duration_minutes: number;
};
type Summary = {
  profile?: { steps: number; kcal?: number };
  log?: { steps: number };
  distance: number | null;
  estimate: number | null;
  totals: { kcal: number };
  remaining: number | null;
};
function Home() {
  const nav = useNav(),
    day = today();
  const s = useData("home" + day, (c) =>
    Promise.all([
      c.api<Summary>("/daily/" + day),
      c.api<Week>("/summary/weekly"),
      c.api<{ weekly_goal: number }>("/summary/weekly-goal"),
      c.api<{ full_name: string; email: string }>("/users/me"),
    ]),
  );
  const d = s.data;
  return (
    <Page s={s}>
      {d && (
        <>
          <Hint>{date(day)} · Tagesübersicht</Hint>
          <Text style={{ ...styles.title, fontSize: 29 }}>
            Hallo, {d[3].full_name?.split(" ")[0] || d[3].email}
          </Text>
          <Card title="Heute">
            {d[0].log ? (
              <>
                <Meter
                  label="Schritte"
                  value={d[0].log.steps}
                  goal={d[0].profile?.steps}
                />
                <Hint>{fmt(d[0].distance!)} km · Details unter Schritte</Hint>
              </>
            ) : (
              <Hint>Heute fehlen noch Schritte.</Hint>
            )}
            <Meter
              label="Kalorien"
              value={d[0].totals.kcal}
              unit="kcal"
              goal={d[0].profile?.kcal ?? d[0].estimate}
              color="#ffbc88"
            />
            {d[0].remaining != null && (
              <Hint>
                {fmt(Math.abs(d[0].remaining))} kcal{" "}
                {d[0].remaining < 0 ? "über dem Ziel" : "übrig"}
              </Hint>
            )}
          </Card>
          <Row>
            {(["Training", "Ernährung", "Schritte"] as const).map((v) => (
              <Button primary key={v} label={v} press={() => nav.navigate(v)} />
            ))}
          </Row>
          <Card title="Wochenbericht">
            <Hint>
              {date(d[1].from_date)} – {date(d[1].to_date)}
            </Hint>
            <Meter
              label="Trainings"
              value={d[1].workouts}
              goal={d[2].weekly_goal}
              color="#bca3ff"
            />
            <T>
              {fmt(d[1].total_volume_kg)} kg Volumen · {d[1].total_sets} Sätze ·{" "}
              {d[1].total_duration_minutes} min
            </T>
          </Card>
        </>
      )}
      <Card title="Auswertung und Alltag">
        <Row>
          {(
            [
              "Fortschritt",
              "Coach",
              "Ziele",
              "Körpergewicht",
              "Tagebuch",
              "Hinweise",
              "Profil",
            ] as const
          ).map((v) => (
            <Button key={v} label={v} press={() => nav.navigate(v)} />
          ))}
        </Row>
      </Card>
      {!d && (
        <>
          <Button label="Training" press={() => nav.navigate("Training")} />
          <Button label="Ernährung" press={() => nav.navigate("Ernährung")} />
          <Button label="Schritte" press={() => nav.navigate("Schritte")} />
        </>
      )}
    </Page>
  );
}
function Profile() {
  const s = useData("profile", (c) =>
    Promise.all([
      c.api<{ full_name: string; email: string }>("/users/me"),
      c.api<{ weekly_goal_workouts: number }>("/preferences/me"),
      c.api<{ wearable: { connected: boolean; provider?: string } }>(
        "/ai/insights",
      ),
    ]),
  );
  const [name, change] = useState<string>(),
    [goal, set] = useState<string>();
  const d = s.data;
  return (
    <Page s={s}>
      {d && (
        <>
          <Card title={d[0].email}>
            <Field
              label="Name"
              value={name ?? d[0].full_name ?? ""}
              onChangeText={change}
            />
            <Button
              label="Namen speichern"
              disabled={s.busy || !name?.trim()}
              press={() =>
                s.save(() =>
                  s.api.api("/users/me", "PATCH", { full_name: name?.trim() }),
                )
              }
            />
            <Field
              numeric
              label="Trainings pro Woche"
              value={goal ?? String(d[1].weekly_goal_workouts)}
              onChangeText={set}
            />
            <Button
              label="Wochenziel speichern"
              disabled={s.busy || !goal}
              press={() =>
                s.save(async () => {
                  if (!goal || !/^[1-7]$/.test(goal))
                    throw Error("Bitte 1 bis 7 Trainings eintragen.");
                  await s.api.api("/preferences/me", "PUT", {
                    weekly_goal_workouts: Number(goal),
                  });
                  set(undefined);
                })
              }
            />
          </Card>
          <Card title="Fitnessuhr">
            {d[2].wearable.connected ? (
              <T>{d[2].wearable.provider}</T>
            ) : (
              <Hint>
                {d[2].wearable.provider
                  ? "Letzte Quelle · " + d[2].wearable.provider + ". "
                  : ""}
                Verbindung und Berechtigungen unter Schritte verwalten.
              </Hint>
            )}
          </Card>
        </>
      )}
      <Button label="Abmelden" press={() => s.run(() => s.api.logout())} />
    </Page>
  );
}
export default function App() {
  const [server, setServer] = useState(() => {
    try {
      return setupOnDevice ? savedServer() : "";
    } catch {
      return "";
    }
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {setupOnDevice && !server ? (
        <ServerSetup connected={setServer} />
      ) : (
        <Connected key={server} server={server} reset={() => setServer("")} />
      )}
    </SafeAreaProvider>
  );
}

function ServerSetup({ connected }: { connected: (server: string) => void }) {
  const [address, setAddress] = useState("");
  const s = useAction();
  return (
    <SafeAreaView edges={["top"]} style={styles.flex}>
      <Page>
        <Text style={{ color: mint, fontSize: 36, fontWeight: "900" }}>
          FitTrack
        </Text>
        <Card title="Deinen Server verbinden">
          <T>Hier verbindest du dein iPhone mit deinem FitTrack-Konto.</T>
          <Hint>
            Gib nur die HTTPS-Adresse deines eigenen FitTrack-Servers ein. Bei
            der Prüfung werden keine Anmeldedaten gesendet.
          </Hint>
          <Field
            label="Serveradresse"
            value={address}
            onChangeText={setAddress}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            editable={!s.busy}
            placeholder="https://fittrack.example.org"
          />
          {!!s.error && (
            <Text accessibilityRole="alert" style={{ color: "#ffacb7" }}>
              {s.error}
            </Text>
          )}
          <Button
            primary
            label={s.busy ? "Verbindung wird geprüft …" : "Verbindung prüfen"}
            disabled={s.busy || !address.trim()}
            press={() =>
              s.run(async () => {
                const base = await checkIphoneServer(address);
                await SecureStore.setItemAsync(serverKey, base, {
                  keychainAccessible:
                    SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
                });
                connected(base);
              })
            }
          />
        </Card>
        <Hint>
          Du hast noch keine Serveradresse? Du kannst die App schließen und die
          Einrichtung später fortsetzen.
        </Hint>
      </Page>
    </SafeAreaView>
  );
}

function Connected({ server, reset }: { server: string; reset: () => void }) {
  const [signed, sign] = useState<boolean>(),
    [error, fail] = useState(false);
  const api = useMemo(() => session(sign), []);
  useEffect(() => {
    if (!signed) return;
    const sync = () => {
      void synchronize(api).catch(() => {});
    };
    sync();
    const timer = setInterval(sync, 15 * 60 * 1000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [api, signed]);
  useEffect(() => {
    api
      .restore()
      .then(() => sign((current) => current ?? false))
      .catch(() => fail(true));
  }, [api]);
  return (
    <Session.Provider value={api}>
      <NavigationContainer theme={theme}>
        {error ? (
          <SafeAreaView>
            <T>Sitzung konnte nicht gelesen werden.</T>
            <Button
              label="Lokal abmelden"
              press={() => api.logout().then(() => fail(false))}
            />
          </SafeAreaView>
        ) : signed === undefined ? (
          <ActivityIndicator color={mint} />
        ) : signed ? (
          <Stack.Navigator
            screenOptions={{ headerBackButtonDisplayMode: "minimal" }}
          >
            <Stack.Screen name="Übersicht" component={Home} />
            <Stack.Screen name="Profil" component={Profile} />
            <Stack.Screen name="Fortschritt" component={Progress} />
            <Stack.Screen name="Ziele" component={Goals} />
            <Stack.Screen name="Körpergewicht" component={Weight} />
            <Stack.Screen name="Tagebuch" component={Journal} />
            <Stack.Screen name="Hinweise" component={Alerts} />
            <Stack.Screen name="Coach" component={Coach} />
            <Stack.Screen name="Training" component={Workouts} />
            <Stack.Screen name="Protokoll" component={Log} />
            <Stack.Screen name="Übungen" component={Exercises} />
            <Stack.Screen name="Pläne" component={Plans} />
            <Stack.Screen
              name="Live"
              component={Live}
              options={{ title: "Live-Training" }}
            />
            <Stack.Screen name="Ernährung" component={Nutrition} />
            <Stack.Screen name="Schritte" component={Steps} />
          </Stack.Navigator>
        ) : (
          <Login server={server} reset={reset} />
        )}
      </NavigationContainer>
    </Session.Provider>
  );
}
