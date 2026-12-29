import { useLanguage } from "./Language";
import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Text,
  View,
} from "react-native";
import {
  Button,
  Card,
  Feedback,
  Field,
  Hint,
  Row,
  T,
  date,
  palette,
  styles,
  today,
  useData,
} from "./ui";
import {
  clockTime,
  field,
  ml,
  portions,
  preferences,
  reminderText,
  scheduleHint,
  settingsPath,
  shift,
  waterPath,
  waterStats,
  type Water,
} from "../../frontend/src/api/water";

function Level({ value }: { value: number }) {
  const { t: tr } = useLanguage();

  const [position] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active) return;
        if (reduced) position.setValue(value);
        else
          Animated.timing(position, {
            toValue: value,
            duration: 400,
            useNativeDriver: false,
          }).start();
      })
      .catch(() => {
        if (active) position.setValue(value);
      });
    return () => {
      active = false;
      position.stopAnimation();
    };
  }, [value, position]);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={tr("Trinkziel")}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{
        height: 10,
        borderRadius: 6,
        backgroundColor: palette.border,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          height: 10,
          backgroundColor: palette.brand,
          width: position.interpolate({
            inputRange: [0, 1],
            outputRange: ["0%", "100%"],
          }),
        }}
      />
    </View>
  );
}

export function WaterCard() {
  const { t: tr } = useLanguage();

  const [now, tick] = useState(() => new Date());
  const [past, pick] = useState("");
  const [open, expand] = useState(false);
  const [amount, enter] = useState("");
  const [goal, changeGoal] = useState<string>();
  const [hour, changeHour] = useState<string>();
  const [removing, confirm] = useState("");
  useEffect(() => {
    const update = () => tick(new Date());
    const timer = setInterval(update, 30000);
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, []);
  const current = today();
  const day = past || current;
  const path = waterPath(day);
  const s = useData(path, (c) => c.api<Water>(path));
  const d = s.data;
  const stats = d && waterStats(d, current, now.getHours());
  const disabled = s.busy || s.loading || s.offline;
  const target = goal ?? String(d?.goal_ml ?? "");
  const start = hour ?? String(d?.reminder_hour ?? "");
  const add = async (text: string, custom = false) => {
    if (
      await s.save(
        () => s.api.api(path, "POST", { ml: field(text, 5000) }),
        "Wasser eingetragen.",
      )
    )
      if (custom) enter((current) => (current === text ? "" : current));
  };
  function move(next: string) {
    pick(next === current ? "" : next);
    confirm("");
    enter("");
  }
  return (
    <Card title={tr("Wasser")}>
      <Feedback s={s} />
      {d && stats && (
        <>
          <Hint>
            {day === current ? tr("Heute") : date(day)} {tr("· manuell")}
          </Hint>
          <Row>
            <Text style={styles.title}>
              {ml(d.total_ml)}
              {d.goal_ml ? " / " + ml(d.goal_ml) : ""}
            </Text>
            <Hint>{tr(stats.label)}</Hint>
          </Row>
          {!!d.goal_ml && <Level value={stats.progress} />}
          {stats.reminder && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: palette.accent }}
            >
              {tr(reminderText)}
            </Text>
          )}
          <Row>
            {portions.map((n) => (
              <Button
                key={n}
                primary={n === 250}
                label={"+ " + ml(n)}
                disabled={disabled}
                press={() => add(String(n))}
              />
            ))}
          </Row>
          <Button
            disabled={s.busy}
            label={open ? tr("Details schließen") : tr("Trinkverlauf & Ziel")}
            press={() => {
              expand(!open);
              move(current);
            }}
          />
          {open && (
            <>
              <Row>
                <Button
                  label={tr("Vortag")}
                  disabled={s.busy}
                  press={() => move(shift(day, -1))}
                />
                <Button
                  label={tr("Folgetag")}
                  disabled={s.busy || day >= current}
                  press={() => move(shift(day, 1))}
                />
                {day !== current && (
                  <Button
                    label={tr("Heute")}
                    disabled={s.busy}
                    press={() => move(current)}
                  />
                )}
              </Row>
              <Field
                numeric
                label={tr("Eigene Menge (ml)")}
                value={amount}
                onChangeText={enter}
              />
              <Button
                label={tr("Wasser eintragen")}
                disabled={disabled || !amount}
                press={() => add(amount, true)}
              />
              <Text style={styles.title}>
                {tr("Einträge ·")} {date(day)}
              </Text>
              {!d.entries.length && <Hint>{tr("Noch keine Einträge.")}</Hint>}
              {d.entries.map((e) => (
                <Row key={e.id}>
                  <T>
                    {ml(e.ml)} {tr("· erfasst um")} {clockTime(e.created_at)}
                  </T>
                  {removing === e.id ? (
                    <>
                      <Button
                        label={tr("Löschen bestätigen")}
                        disabled={disabled}
                        press={() =>
                          s.save(
                            () => s.api.api(path + "/" + e.id, "DELETE"),
                            "Eintrag gelöscht.",
                          )
                        }
                      />
                      <Button
                        label={tr("Abbrechen")}
                        press={() => confirm("")}
                      />
                    </>
                  ) : (
                    <Button
                      label={tr("Entfernen")}
                      disabled={disabled}
                      press={() => confirm(e.id)}
                    />
                  )}
                </Row>
              ))}
              <Button
                label={tr("Wasser aktualisieren")}
                disabled={s.loading || s.busy}
                press={s.reload}
              />
              <Text style={styles.title}>{tr("Letzte sieben Tage")}</Text>
              <Hint>{tr(stats.summary)}</Hint>
              {stats.week.map(([iso, v]) => (
                <View key={iso} style={{ gap: 4 }}>
                  <T>
                    {date(iso)} · {ml(v)}
                  </T>
                  <View
                    style={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: palette.border,
                    }}
                  >
                    <View
                      style={{
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: palette.accent,
                        width: `${(100 * v) / stats.peak}%`,
                      }}
                    />
                  </View>
                </View>
              ))}
              <Field
                numeric
                label={tr("Trinkziel pro Tag (ml)")}
                editable={!disabled}
                value={target}
                onChangeText={changeGoal}
              />
              <Field
                numeric
                label={tr("Erinnerung ab (0–23 Uhr)")}
                editable={!disabled}
                value={start}
                onChangeText={changeHour}
              />
              <Hint>
                {tr(scheduleHint)}{" "}
                {tr("Push separat unter „Hinweise“ aktivieren.")}
              </Hint>
              <Button
                label={tr("Trinkziel speichern")}
                primary
                disabled={disabled}
                press={async () => {
                  if (
                    await s.save(
                      () =>
                        s.api.api(
                          settingsPath,
                          "PUT",
                          preferences(target, start),
                        ),
                      "Einstellungen gespeichert.",
                    )
                  ) {
                    changeGoal(undefined);
                    changeHour(undefined);
                  }
                }}
              />
            </>
          )}
        </>
      )}
    </Card>
  );
}
