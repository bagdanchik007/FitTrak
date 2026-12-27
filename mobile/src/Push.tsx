import React, { useState } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Secure from "expo-secure-store";
import { Card, Button, Hint, Field, Row, useData, number } from "./ui";

const key = "push.subscription";
const labels: Record<string, string> = {
  workout: "Training",
  food: "Ernährung",
  water: "Trinkprotokoll",
  goals: "Ziele",
  steps: "Schrittziel",
  week: "Wochenbericht",
};
type Options = {
  id: string;
  categories: string[];
  hour: number;
  quiet_from: number;
  quiet_to: number;
};
export function Push() {
  const s = useData(
    "push",
    async () =>
      JSON.parse((await Secure.getItemAsync(key)) ?? "null") as Options | null,
  );
  const [selected, select] = useState<string[]>(),
    [hour, h] = useState<string>(),
    [from, f] = useState<string>(),
    [to, t] = useState<string>();
  const cats = selected ?? s.data?.categories ?? [];
  const values = [
    hour ?? String(s.data?.hour ?? 18),
    from ?? String(s.data?.quiet_from ?? 22),
    to ?? String(s.data?.quiet_to ?? 8),
  ];
  async function save() {
    if (!cats.length) {
      if (s.data)
        await s.api.api("/notifications/device/" + s.data.id, "DELETE");
      await Secure.deleteItemAsync(key);
      return;
    }
    const times = values.map((v) => number(v, 0, 23));
    if (times.some((v) => !Number.isInteger(v)))
      throw Error("Bitte volle Stunden wählen.");
    const projectId =
      Constants.easConfig?.projectId ??
      Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId || !Device.isDevice)
      throw Error(
        "Push benötigt ein echtes Gerät und einen eingerichteten EAS-Build.",
      );
    const notifications = await import("expo-notifications");
    if (Platform.OS === "android")
      await notifications.setNotificationChannelAsync("fitness", {
        name: "FitTrack",
        importance: notifications.AndroidImportance.DEFAULT,
      });
    const permission = await notifications.getPermissionsAsync();
    if (
      !permission.granted &&
      (!permission.canAskAgain ||
        !(await notifications.requestPermissionsAsync()).granted)
    )
      throw Error(
        "Benachrichtigungen bitte in den Systemeinstellungen erlauben.",
      );
    const token = (await notifications.getExpoPushTokenAsync({ projectId }))
      .data;
    const settings = {
      categories: cats,
      hour: times[0],
      quiet_from: times[1],
      quiet_to: times[2],
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    const result = await s.api.api<{ id: string }>(
      "/notifications/device",
      "PUT",
      { token, ...settings },
    );
    if (s.data && s.data.id !== result.id)
      await s.api.api("/notifications/device/" + s.data.id, "DELETE");
    await Secure.setItemAsync(
      key,
      JSON.stringify({ ...settings, id: result.id }),
    );
  }
  return (
    <Card title="Push-Mitteilungen">
      <Hint>
        Wähle deine Erinnerungen. Expo verarbeitet die Gerätekennung und den
        Nachrichtentext. Auf dem Sperrbildschirm können andere Personen Hinweise
        sehen.
      </Hint>
      <Row>
        {Object.entries(labels).map(([k, label]) => (
          <Button
            key={k}
            label={(cats.includes(k) ? "✓ " : "") + label}
            primary={cats.includes(k)}
            press={() =>
              select(
                cats.includes(k) ? cats.filter((x) => x !== k) : [...cats, k],
              )
            }
          />
        ))}
      </Row>
      <Hint>
        Ortszeit · {Intl.DateTimeFormat().resolvedOptions().timeZone}.
        Wochenbericht am Sonntag. Schrittziel nach Erreichen außerhalb der
        Ruhezeit.
      </Hint>
      <Field
        numeric
        label="Erinnerungen ab (0–23 Uhr)"
        value={values[0]}
        onChangeText={h}
      />
      <Field numeric label="Ruhe ab" value={values[1]} onChangeText={f} />
      <Field numeric label="Ruhe bis" value={values[2]} onChangeText={t} />
      <Button
        primary
        disabled={s.busy || s.loading}
        label={cats.length ? "Auswahl speichern" : "Push deaktivieren"}
        press={() => s.save(save)}
      />
      <Hint>
        {s.busy
          ? "Speichere …"
          : s.error ||
            s.notice ||
            (s.data ? "Auf diesem Gerät aktiviert" : "Deaktiviert")}
      </Hint>
    </Card>
  );
}
