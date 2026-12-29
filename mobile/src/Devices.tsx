import { useLanguage } from "./Language";
import React, { useState } from "react";
import { Alert, Platform } from "react-native";
import { active, connect, disconnect, synchronize } from "./activity";
import { Button, Card, Hint, Field, Row, T, number, useData, fmt } from "./ui";
export const sources: Record<string, string> = {
  manual: "Manuell",
  healthkit: "Apple Health (Archiv)",
  health_connect: "Health Connect",
  pedometer: "Bewegungssensor",
};
export function Devices({
  day,
  reload,
}: {
  day: string;
  reload: () => Promise<void>;
}) {
  const { t: tr } = useLanguage();

  const s = useData("activity" + day, async (api) =>
    Promise.all([
      api.api<Record<string, { days: number; steps: number }>>(
        "/daily/" + day + "/activity",
      ),
      Platform.OS === "web" ? null : await active(),
      api.api<{ id: string }>("/users/me"),
    ]),
  );
  const [stride, set] = useState("75"),
    [message, tell] = useState("");
  const c = s.data?.[1],
    own = c && c.owner === s.data?.[2].id;
  const name = "Health Connect";
  function start(sensor?: boolean) {
    return s.save(async () => {
      if (sensor !== undefined)
        await connect(s.api, number(stride, 10, 200), sensor);
      tell((await synchronize(s.api, 30)) ?? "Synchronisierung läuft");
      await reload();
    });
  }
  return (
    <Card title={tr("Aktivitätsdaten")}>
      {s.data &&
        Object.entries({
          day: "Tag",
          week: "Woche",
          month: "Monat",
          year: "Jahr",
        }).map(([k, label]) => {
          const row = s.data![0][k];
          return (
            <T key={k}>
              {tr(label)} ·{" "}
              {row.days
                ? fmt(row.steps) +
                  (" " + tr("Schritte an") + " ") +
                  row.days +
                  (" " + tr("Tag(en)") + "")
                : tr("Keine Daten")}
            </T>
          );
        })}
      {Platform.OS !== "web" && (
        <>
          <Hint>
            {tr(
              "Mit deiner Zustimmung liest FitTrack Schritte, aktive Kalorien und Strecke aus",
            )}{" "}
            {name}{" "}
            {tr(
              "einschließlich verbundener Uhren oder zählt per Bewegungssensor. Bis zu 30 Tage werden verschlüsselt auf dem Gerät zwischengespeichert und an dein Konto übertragen. Manuelle Tage haben Vorrang. Kein GPS.",
            )}
          </Hint>
          {c ? (
            <>
              <T>
                {own
                  ? (c.sensor ? tr("Bewegungssensor") : name) +
                    (" " + tr("aktiviert") + "")
                  : tr("Anderes Konto verbunden")}
              </T>
              {own && (
                <Button
                  label={tr("Jetzt synchronisieren")}
                  press={() => start()}
                  disabled={s.busy}
                />
              )}
              <Button
                label={tr("Trennen und lokalen Puffer löschen")}
                press={() =>
                  s.run(async () => {
                    await disconnect();
                    tell("Getrennt.");
                    await s.reload();
                  })
                }
              />
              <Hint>
                {tr(
                  "Zum Entzug der Leserechte bitte auch die Systemeinstellungen öffnen.",
                )}
              </Hint>
            </>
          ) : (
            <>
              <Field
                numeric
                label={tr("Schrittlänge (cm)")}
                value={stride}
                onChangeText={set}
              />
              <Row>
                <Button
                  disabled={s.busy}
                  label={name + (" " + tr("erlauben") + "")}
                  press={() => start(false)}
                />
                <Button
                  disabled={s.busy}
                  label={tr("Sensor erlauben")}
                  press={() => start(true)}
                />
              </Row>
              {Platform.OS === "android" && (
                <Hint>
                  {tr(
                    "Der direkte Sensor zählt nur während der App-Nutzung ab Aktivierung.",
                  )}
                </Hint>
              )}
            </>
          )}
        </>
      )}
      {Platform.OS !== "web" && s.data && !c && (
        <Button
          label={tr("Importierte Tage löschen")}
          disabled={s.busy}
          press={() =>
            Alert.alert(
              tr("Importierte Tage löschen?"),
              tr(
                "Dies entfernt alle automatisch erfassten Aktivitätstage in deinem Konto. Manuelle Schritte bleiben erhalten.",
              ),
              [
                { text: tr("Abbrechen"), style: "cancel" },
                {
                  text: tr("Löschen"),
                  style: "destructive",
                  onPress: () =>
                    void s.save(async () => {
                      await s.api.api("/daily/sync/steps", "DELETE");
                      tell("Importierte Tage gelöscht");
                      await reload();
                    }),
                },
              ],
            )
          }
        />
      )}
      <Hint>
        {s.busy
          ? tr("Synchronisiere …")
          : tr(s.error) || tr(message) || tr(s.notice)}
      </Hint>
    </Card>
  );
}
