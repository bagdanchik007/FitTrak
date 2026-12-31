import { useLanguage } from "./Language";
import { pushToken } from "./pushPermission";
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
  const { t: tr } = useLanguage();

  const s = useData(
    "push",
    async () =>
      JSON.parse((await Secure.getItemAsync(key)) ?? "null") as Options | null,
  );
  const [selected, select] = useState<string[]>(),
    [hour, h] = useState<string>(),
    [from, f] = useState<string>(),
    [to, t] = useState<string>();
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;
  const available =
    Platform.OS === "android" &&
    Device.isDevice &&
    projectId &&
    Constants.expoConfig?.extra?.pushConfigured === true;
  const cats = selected ?? s.data?.categories ?? [];
  const values = [
    hour ?? String(s.data?.hour ?? 18),
    from ?? String(s.data?.quiet_from ?? 22),
    to ?? String(s.data?.quiet_to ?? 8),
  ];
  async function disable() {
    if (s.data) await s.api.api("/notifications/device/" + s.data.id, "DELETE");
    await Secure.deleteItemAsync(key);
  }
  async function save() {
    if (!cats.length) return disable();
    const times = values.map((v) => number(v, 0, 23));
    if (times.some((v) => !Number.isInteger(v)))
      throw Error("Bitte volle Stunden wählen.");
    const token = await pushToken(
      projectId,
      Device.isDevice,
      Platform.OS === "android",
      () => import("expo-notifications"),
    );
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
  if (!available) {
    return (
      <Card title={tr("Push-Mitteilungen")}>
        <Hint>
          {tr(
            "Push ist in dieser App-Version auf diesem Gerät nicht verfügbar.",
          )}
        </Hint>
        {s.data && (
          <Button
            label={tr("Push deaktivieren")}
            disabled={s.busy || s.loading}
            press={() => s.save(disable)}
          />
        )}
        <Hint>{tr(s.error || s.notice)}</Hint>
      </Card>
    );
  }
  return (
    <Card title={tr("Push-Mitteilungen")}>
      <Hint>
        {tr(
          "Wähle deine Erinnerungen. Expo verarbeitet die Gerätekennung und den Nachrichtentext. Auf dem Sperrbildschirm können andere Personen Hinweise sehen.",
        )}
      </Hint>
      <Row>
        {Object.entries(labels).map(([k, label]) => (
          <Button
            key={k}
            label={(cats.includes(k) ? "✓ " : "") + tr(label)}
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
        {tr("Ortszeit ·")} {Intl.DateTimeFormat().resolvedOptions().timeZone}
        {tr(
          ". Wochenbericht am Sonntag. Schrittziel nach Erreichen außerhalb der Ruhezeit.",
        )}
      </Hint>
      <Field
        numeric
        label={tr("Erinnerungen ab (0–23 Uhr)")}
        value={values[0]}
        onChangeText={h}
      />
      <Field numeric label={tr("Ruhe ab")} value={values[1]} onChangeText={f} />
      <Field
        numeric
        label={tr("Ruhe bis")}
        value={values[2]}
        onChangeText={t}
      />
      <Button
        primary
        disabled={s.busy || s.loading}
        label={cats.length ? tr("Auswahl speichern") : tr("Push deaktivieren")}
        press={() => s.save(save)}
      />
      <Hint>
        {s.busy
          ? tr("Speichere …")
          : tr(s.error) ||
            tr(s.notice) ||
            (s.data ? tr("Auf diesem Gerät aktiviert") : tr("Deaktiviert"))}
      </Hint>
    </Card>
  );
}
