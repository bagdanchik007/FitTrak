import { useLanguage } from "./Language";
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Text } from "react-native";
import {
  fetchRestSuggestion,
  restClock,
  type SetValues,
} from "../../frontend/src/api/rest";
import { Button, Card, Hint, Row, palette, styles, useApi } from "./ui";

export function Rest({ sets }: { sets: SetValues[] }) {
  const { t: tr } = useLanguage();

  const api = useApi();
  const [offset, choose] = useState(0);
  const index = Math.max(0, sets.length - 1 - offset);
  const { kg, reps, rpe } = sets[index];
  const query = JSON.stringify([kg, reps, rpe]);
  const [result, receive] = useState<{
    query: string;
    seconds: number | null;
    error: boolean;
  }>();
  const seconds = result?.query === query ? result.seconds : null;
  const error = result?.query === query && result.error;
  const [clock] = useState(() => restClock());
  const left = useSyncExternalStore(clock.subscribe, clock.snapshot);
  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      fetchRestSuggestion((path) => api.api(path), { kg, reps, rpe })
        .then((n) => {
          if (active) receive({ query, seconds: n, error: false });
        })
        .catch(() => {
          if (active) receive({ query, seconds: null, error: true });
        });
    }, 450);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [kg, reps, rpe, api, query]);
  return (
    <Card title={tr("Satzpause")}>
      <Row>
        <Button
          label={tr("Vorheriger")}
          disabled={!index}
          press={() => choose(sets.length - index)}
        />
        <Hint>
          {tr("Satz")} {index + 1}
        </Hint>
        <Button
          label={tr("Nächster")}
          disabled={index === sets.length - 1}
          press={() => choose(sets.length - index - 2)}
        />
      </Row>
      <Hint>
        {error
          ? tr("Pausenvorschlag nicht verfügbar.")
          : seconds
            ? "" +
              tr("Vorschlag nach") +
              " " +
              (rpe ? tr("Belastung") : tr("Wiederholungen und Gewicht")) +
              " · " +
              seconds +
              " s"
            : tr("Wiederholungen für einen Pausenvorschlag eintragen.")}
      </Hint>
      {left === null ? (
        <Row>
          {seconds !== null && (
            <Button
              primary
              label={tr("Vorschlag starten")}
              press={() => clock.start(seconds)}
            />
          )}
          {[60, 90, 120].map((n) => (
            <Button key={n} label={n + " s"} press={() => clock.start(n)} />
          ))}
        </Row>
      ) : (
        <Row>
          <Text
            style={[styles.title, { color: palette.accent }]}
            accessibilityLiveRegion={left ? "none" : "polite"}
          >
            {left
              ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
              : tr("Pause beendet")}
          </Text>
          <Button label={tr("+15 s")} press={clock.extend} />
          <Button
            label={left ? tr("Beenden") : tr("Zurücksetzen")}
            press={clock.stop}
          />
        </Row>
      )}
    </Card>
  );
}
