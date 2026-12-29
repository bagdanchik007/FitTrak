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
      accessibilityLabel="Trinkziel"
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
    <Card title="Wasser">
      <Feedback s={s} />
      {d && stats && (
        <>
          <Hint>{day === current ? "Heute" : date(day)} · manuell</Hint>
          <Row>
            <Text style={styles.title}>
              {ml(d.total_ml)}
              {d.goal_ml ? " / " + ml(d.goal_ml) : ""}
            </Text>
            <Hint>{stats.label}</Hint>
          </Row>
          {!!d.goal_ml && <Level value={stats.progress} />}
          {stats.reminder && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: palette.accent }}
            >
              {reminderText}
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
            label={open ? "Details schließen" : "Trinkverlauf & Ziel"}
            press={() => {
              expand(!open);
              move(current);
            }}
          />
          {open && (
            <>
              <Row>
                <Button
                  label="Vortag"
                  disabled={s.busy}
                  press={() => move(shift(day, -1))}
                />
                <Button
                  label="Folgetag"
                  disabled={s.busy || day >= current}
                  press={() => move(shift(day, 1))}
                />
                {day !== current && (
                  <Button
                    label="Heute"
                    disabled={s.busy}
                    press={() => move(current)}
                  />
                )}
              </Row>
              <Field
                numeric
                label="Eigene Menge (ml)"
                value={amount}
                onChangeText={enter}
              />
              <Button
                label="Wasser eintragen"
                disabled={disabled || !amount}
                press={() => add(amount, true)}
              />
              <Text style={styles.title}>Einträge · {date(day)}</Text>
              {!d.entries.length && <Hint>Noch keine Einträge.</Hint>}
              {d.entries.map((e) => (
                <Row key={e.id}>
                  <T>
                    {ml(e.ml)} · erfasst um {clockTime(e.created_at)}
                  </T>
                  {removing === e.id ? (
                    <>
                      <Button
                        label="Löschen bestätigen"
                        disabled={disabled}
                        press={() =>
                          s.save(
                            () => s.api.api(path + "/" + e.id, "DELETE"),
                            "Eintrag gelöscht.",
                          )
                        }
                      />
                      <Button label="Abbrechen" press={() => confirm("")} />
                    </>
                  ) : (
                    <Button
                      label="Entfernen"
                      disabled={disabled}
                      press={() => confirm(e.id)}
                    />
                  )}
                </Row>
              ))}
              <Button
                label="Wasser aktualisieren"
                disabled={s.loading || s.busy}
                press={s.reload}
              />
              <Text style={styles.title}>Letzte sieben Tage</Text>
              <Hint>{stats.summary}</Hint>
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
                label="Trinkziel pro Tag (ml)"
                editable={!disabled}
                value={target}
                onChangeText={changeGoal}
              />
              <Field
                numeric
                label="Erinnerung ab (0–23 Uhr)"
                editable={!disabled}
                value={start}
                onChangeText={changeHour}
              />
              <Hint>
                {scheduleHint} Push separat unter „Hinweise“ aktivieren.
              </Hint>
              <Button
                label="Trinkziel speichern"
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
