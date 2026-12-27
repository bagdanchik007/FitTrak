import { synchronize } from "./src/activity";
import React, { useEffect, useMemo, useState } from "react";
import { AppState, ActivityIndicator, Text, View } from "react-native";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { session } from "./src/session";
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
  palette,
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
    background: palette.background,
    card: palette.surface,
    primary: mint,
    border: palette.border,
  },
};
function Login() {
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
          <Text
            style={{
              color: mint,
              fontStyle: "italic",
              letterSpacing: -2,
              fontSize: 42,
              fontWeight: "900",
            }}
          >
            FitTrack
          </Text>
          <T>Training, Ernährung und Fortschritt</T>
        </View>
        <Card title={register ? "Konto erstellen" : "Willkommen zurück"}>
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
              color="#ff9a3d"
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
              color="#ff9a3d"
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
    <SafeAreaProvider>
      <StatusBar style="light" />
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
            <Login />
          )}
        </NavigationContainer>
      </Session.Provider>
    </SafeAreaProvider>
  );
}
