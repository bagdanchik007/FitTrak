import { LoadLab } from "./src/LoadLab";
import { DashboardOrder } from "./src/DashboardOrder";
import { WaterCard } from "./src/WaterCard";
import { ActivityRing } from "./src/ActivityRing";
import { useLanguage, LanguageProvider, LanguageButton } from "./src/Language";
import * as SecureStore from "expo-secure-store";
import { synchronize } from "./src/activity";
import React, { useEffect, useMemo, useState } from "react";
import { AppState, ActivityIndicator, Text, View } from "react-native";
import { DarkTheme, NavigationContainer } from "@react-navigation/native";
import { Welcome, Wordmark } from "./src/Welcome";
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";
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
  palette,
  styles,
  today,
  useAction,
  useApi,
  useData,
} from "./src/ui";
import { useNav, type GuestRoutes, type Routes } from "./src/routes";
import { Steps, Nutrition } from "./src/Daily";
import { Workouts, Exercises, Plans, Log, Live } from "./src/Training";
import { Progress, Goals, Weight, Journal, Alerts, Coach } from "./src/More";

const Guest = createNativeStackNavigator<GuestRoutes>();
const Stack = createNativeStackNavigator<Routes>();
const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: palette.background,
    card: palette.surface,
    primary: palette.brand,
    border: palette.border,
  },
};
function Login({ route }: NativeStackScreenProps<GuestRoutes, "Zugang">) {
  const { t: tr } = useLanguage();

  const api = useApi(),
    s = useAction();
  const [email, mail] = useState(""),
    [password, pass] = useState(""),
    [name, change] = useState(""),
    [register, mode] = useState(route.params.register);
  return (
    <View style={styles.flex}>
      <Page>
        <View style={{ paddingVertical: 36, gap: 12 }}>
          <Wordmark large />
          <T>{tr("Training, Ernährung und Fortschritt")}</T>
        </View>
        <Card title={tr(register ? "Konto erstellen" : "Willkommen zurück")}>
          {register && (
            <Field label={tr("Name")} value={name} onChangeText={change} />
          )}
          <Field
            label={tr("E-Mail")}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={mail}
          />
          <Field
            label={tr("Passwort")}
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={pass}
          />
          {!!s.error && (
            <Text accessibilityRole="alert" style={{ color: "#ffacb7" }}>
              {tr(s.error)}
            </Text>
          )}
          <Button
            primary
            disabled={s.busy || !email.trim() || !password}
            label={tr(
              s.busy
                ? "Bitte warten …"
                : register
                  ? "Registrieren"
                  : "Anmelden",
            )}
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
            label={tr(register ? "Anmelden" : "Konto erstellen")}
            press={() => mode(!register)}
          />
        </Card>
      </Page>
    </View>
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
  const { t: tr, lang } = useLanguage();

  const nav = useNav(),
    day = today();
  const s = useData("home" + day, (c) =>
    Promise.all([
      c.api<Summary>("/daily/" + day),
      c.api<Week>("/summary/weekly"),
      c.api<{ weekly_goal: number }>("/summary/weekly-goal"),
      c.api<{ id: string; full_name: string; email: string }>("/users/me"),
    ]),
  );
  const d = s.data;
  const key = d && "dashboard." + d[3].id;
  const [hiddenKey, hide] = useState("");
  useEffect(() => {
    let active = true;
    if (key)
      SecureStore.getItemAsync(key)
        .then((value) => {
          if (active) hide(value === "compact" ? key : "");
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [key]);
  const compact = hiddenKey === key;
  return (
    <Page s={s}>
      {d && (
        <>
          <Hint>
            {new Date().toLocaleDateString(lang, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </Hint>
          <Text style={{ ...styles.title, fontSize: 29 }}>
            {tr("Hallo")}, {d[3].full_name?.split(" ")[0] || d[3].email}!
          </Text>
          <DashboardOrder
            key={key}
            account={key!}
            blocks={{
              activity: (
                <Card>
                  <Row>
                    <ActivityRing
                      steps={d[0].log?.steps}
                      goal={d[0].profile?.steps}
                    />
                    <View style={{ flex: 1, minWidth: 112, gap: 5 }}>
                      <Text style={[styles.text, { fontWeight: "800" }]}>
                        {tr("Deine Aktivität")}
                      </Text>
                      <Hint>
                        {!d[0].log
                          ? tr("Schritte eintragen")
                          : d[0].profile?.steps
                            ? Math.round(
                                (100 * d[0].log.steps) / d[0].profile.steps,
                              ) +
                              " % " +
                              tr("des Schrittziels")
                            : tr("Schrittziel festlegen")}
                      </Hint>
                      {d[0].distance != null && (
                        <Text
                          style={{ fontWeight: "700", color: palette.accent }}
                        >
                          {fmt(d[0].distance)} km {tr("zurückgelegt")}
                        </Text>
                      )}
                    </View>
                  </Row>
                </Card>
              ),
              metrics: (
                <Row>
                  <View style={styles.flex}>
                    <Card>
                      <Hint>{tr("Erfasste Kalorien")}</Hint>
                      <Text style={styles.title}>
                        {fmt(d[0].totals.kcal)} kcal
                      </Text>
                    </Card>
                  </View>
                  <View style={styles.flex}>
                    <Card>
                      <Hint>{tr("Trainings diese Woche")}</Hint>
                      <Text style={styles.title}>
                        {d[1].workouts} / {d[2].weekly_goal}
                      </Text>
                    </Card>
                  </View>
                </Row>
              ),
              actions: (
                <Row>
                  <Button
                    primary
                    label={tr("Training erfassen")}
                    press={() => nav.navigate("Protokoll")}
                  />
                  <Button
                    label={tr("Ernährung")}
                    press={() => nav.navigate("Ernährung")}
                  />
                  <Button
                    label={tr("Körpergewicht")}
                    press={() => nav.navigate("Körpergewicht")}
                  />
                </Row>
              ),
              water: <WaterCard />,
            }}
          />
          <Card title={tr("Heute")}>
            <Meter
              label={tr("Kalorien")}
              value={d[0].totals.kcal}
              unit="kcal"
              goal={d[0].profile?.kcal ?? d[0].estimate}
              color="#ff9a3d"
            />
            {d[0].remaining != null && (
              <Hint>
                {fmt(Math.abs(d[0].remaining))} kcal{" "}
                {d[0].remaining < 0 ? tr("über dem Ziel") : tr("übrig")}
              </Hint>
            )}
          </Card>
          <Row>
            {(["Training", "Schritte"] as const).map((v) => (
              <Button
                primary
                key={v}
                label={tr(v)}
                press={() => nav.navigate(v)}
              />
            ))}
          </Row>
          <LoadLab />
          {!compact && (
            <Card title={tr("Wochenbericht")}>
              <Hint>
                {date(d[1].from_date)} – {date(d[1].to_date)}
              </Hint>
              <Meter
                label={tr("Trainings")}
                value={d[1].workouts}
                goal={d[2].weekly_goal}
                color="#ff9a3d"
              />
              <T>
                {fmt(d[1].total_volume_kg)} {tr("kg Volumen ·")}{" "}
                {d[1].total_sets} {tr("Sätze ·")} {d[1].total_duration_minutes}{" "}
                min
              </T>
            </Card>
          )}
          <Button
            label={
              compact
                ? tr("Wochenbericht anzeigen")
                : tr("Wochenbericht ausblenden")
            }
            press={() => {
              if (!key) return;
              hide(compact ? "" : key);
              void SecureStore.setItemAsync(
                key,
                compact ? "full" : "compact",
              ).catch(() => {});
            }}
          />
        </>
      )}
      <Card title={tr("Auswertung und Alltag")}>
        <Row>
          {(
            [
              "Fortschritt",
              "Coach",
              "Ziele",
              ...(!d ? ["Körpergewicht" as const] : []),
              "Tagebuch",
              "Hinweise",
              "Profil",
            ] as const
          ).map((v) => (
            <Button key={v} label={tr(v)} press={() => nav.navigate(v)} />
          ))}
        </Row>
      </Card>
      {!d && (
        <>
          <Button
            label={tr("Training")}
            press={() => nav.navigate("Training")}
          />
          <Button
            label={tr("Ernährung")}
            press={() => nav.navigate("Ernährung")}
          />
          <Button
            label={tr("Schritte")}
            press={() => nav.navigate("Schritte")}
          />
        </>
      )}
    </Page>
  );
}
function Profile() {
  const { t: tr } = useLanguage();

  const s = useData("profile", (c) =>
    Promise.all([
      c.api<{ id: string; full_name: string; email: string }>("/users/me"),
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
              label={tr("Name")}
              value={name ?? d[0].full_name ?? ""}
              onChangeText={change}
            />
            <Button
              label={tr("Namen speichern")}
              disabled={s.busy || !name?.trim()}
              press={() =>
                s.save(() =>
                  s.api.api("/users/me", "PATCH", { full_name: name?.trim() }),
                )
              }
            />
            <Field
              numeric
              label={tr("Trainings pro Woche")}
              value={goal ?? String(d[1].weekly_goal_workouts)}
              onChangeText={set}
            />
            <Button
              label={tr("Wochenziel speichern")}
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
          <Card title={tr("Fitnessuhr")}>
            {d[2].wearable.connected ? (
              <T>{d[2].wearable.provider}</T>
            ) : (
              <Hint>
                {d[2].wearable.provider
                  ? "" +
                    tr("Letzte Quelle ·") +
                    " " +
                    d[2].wearable.provider +
                    ". "
                  : ""}
                {tr("Verbindung und Berechtigungen unter Schritte verwalten.")}
              </Hint>
            )}
          </Card>
        </>
      )}
      <Button
        label={tr("Abmelden")}
        press={() => s.run(() => s.api.logout())}
      />
    </Page>
  );
}
export default function App() {
  return (
    <LanguageProvider>
      <Root />
    </LanguageProvider>
  );
}
function Root() {
  const { t: tr } = useLanguage();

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
              <T>{tr("Sitzung konnte nicht gelesen werden.")}</T>
              <Button
                label={tr("Lokal abmelden")}
                press={() => api.logout().then(() => fail(false))}
              />
            </SafeAreaView>
          ) : signed === undefined ? (
            <ActivityIndicator color={palette.brand} />
          ) : signed ? (
            <Stack.Navigator
              screenOptions={({ route }) => ({
                title: tr(route.name),
                headerRight: () => <LanguageButton />,
                headerBackButtonDisplayMode: "minimal",
                headerStyle: { backgroundColor: palette.background },
                headerTintColor: palette.accent,
                headerTitleStyle: { fontWeight: "800", color: palette.ink },
                headerShadowVisible: false,
              })}
            >
              <Stack.Screen
                name="Übersicht"
                component={Home}
                options={{
                  headerTitle: () => <Wordmark />,
                }}
              />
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
                options={{ title: tr("Live-Training") }}
              />
              <Stack.Screen name="Ernährung" component={Nutrition} />
              <Stack.Screen name="Schritte" component={Steps} />
            </Stack.Navigator>
          ) : (
            <Guest.Navigator
              screenOptions={{
                headerStyle: { backgroundColor: palette.background },
                headerTintColor: palette.accent,
              }}
            >
              <Guest.Screen
                name="Willkommen"
                component={Welcome}
                options={{ headerShown: false }}
              />
              <Guest.Screen
                name="Zugang"
                component={Login}
                options={{
                  title: "FitTrack",
                  headerRight: () => <LanguageButton />,
                }}
              />
            </Guest.Navigator>
          )}
        </NavigationContainer>
      </Session.Provider>
    </SafeAreaProvider>
  );
}
