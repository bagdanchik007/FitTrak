import { useLanguage } from "./Language";
import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  frequency,
  zones,
  overview,
  regionLabel,
  restLabel,
  type MuscleReport,
} from "../../frontend/src/api/muscles";
import { Card, Hint, Row, T, palette, styles } from "./ui";
import { pictures } from "./pictures";
import { de } from "./Training";

export function MuscleOverview({
  report,
  days,
}: {
  report: MuscleReport;
  days: number;
}) {
  const { t: tr, lang } = useLanguage();

  const [selected, select] = useState("");
  const {
    key,
    groups,
    byGroup,
    muscle: m,
    image,
    last,
    week,
  } = overview(report, selected, lang);
  const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const display = (iso: string) =>
    new Intl.DateTimeFormat(lang, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(iso + "T00:00:00Z"));
  const stats = frequency(m, report.as_of, days);
  const count = (group: string) =>
    frequency(byGroup.get(group), report.as_of, days)?.active;
  const peak = Math.max(1, ...groups.map((g) => count(g) ?? 0));
  return (
    <Card title={tr("Belastung & Erholung")}>
      <Hint>
        {tr("Muskelgruppe auswählen")} · {tr("Trainingstage")} / {days}{" "}
        {tr("Tage")} · {tr("Balken im Vergleich zur häufigsten Gruppe.")}
      </Hint>
      {image && pictures[image] && (
        <View
          style={{
            width: "100%",
            maxWidth: 480,
            aspectRatio: 480 / 260,
            alignSelf: "center",
          }}
        >
          <Image
            pointerEvents="none"
            source={pictures[image]}
            resizeMode="contain"
            style={{ width: "100%", height: "100%", borderRadius: 14 }}
          />
          {zones.map((r) => (
            <Pressable
              key={r.x + "-" + r.y}
              accessible={false}
              focusable={false}
              onPress={() => select(r.group)}
              style={{
                position: "absolute",
                left: `${(100 * r.x) / 480}%`,
                top: `${(100 * r.y) / 260}%`,
                width: `${(100 * r.w) / 480}%`,
                height: `${(100 * r.h) / 260}%`,
              }}
            />
          ))}
        </View>
      )}
      <Row>
        {groups.map((group) => {
          const active = key === group;
          const item = byGroup.get(group);
          return (
            <Pressable
              key={group}
              accessibilityRole="button"
              accessibilityLabel={tr(regionLabel(group, de))}
              accessibilityHint={restLabel(item, tr)}
              accessibilityState={{ selected: active }}
              onPress={() => select(group)}
              style={{
                flexGrow: 1,
                flexBasis: 106,
                minHeight: 52,
                padding: 9,
                borderRadius: 12,
                borderWidth: 1,
                backgroundColor: active ? "#352012" : palette.background,
                borderColor: active ? palette.brand : palette.border,
              }}
            >
              <Text
                style={{
                  color: active ? palette.accent : palette.ink,
                  fontWeight: "700",
                }}
              >
                {tr(regionLabel(group, de))}
              </Text>
              <Text style={{ color: palette.accent }}>
                {count(group) ?? "–"} / {days}
              </Text>
              <View
                style={{
                  height: 6,
                  borderRadius: 4,
                  backgroundColor: palette.border,
                  marginVertical: 6,
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 4,
                    backgroundColor: palette.brand,
                    width: `${(100 * (count(group) ?? 0)) / peak}%`,
                  }}
                />
              </View>
              <Text style={{ color: palette.muted, fontSize: 13 }}>
                {restLabel(item, tr)}
              </Text>
            </Pressable>
          );
        })}
      </Row>
      <Text accessibilityLiveRegion="polite" style={styles.title}>
        {tr(regionLabel(key, de))} · {restLabel(m, tr)}
      </Text>
      {stats && (
        <View
          style={{
            padding: 14,
            backgroundColor: "#352012",
            borderRadius: 14,
            gap: 6,
          }}
        >
          <T>{tr("Trainingshäufigkeit")}</T>
          <Text
            style={{ fontWeight: "800", fontSize: 18, color: palette.accent }}
          >
            {stats.active} / {days} {tr("Trainingstage")}
          </Text>
          <T>
            {tr("Ø Tage pro Woche")} · {number.format(stats.weekly)}
          </T>
          <Hint>
            {tr("Jeder Tag mit mindestens einem Arbeitssatz zählt einmal.")}
          </Hint>
        </View>
      )}
      {m ? (
        <View style={{ gap: 10 }}>
          {last && (
            <Hint>
              {tr("Letzte Einheit am")} {display(last)}
            </Hint>
          )}
          <T>
            {m.sets} {tr("Sätze")} · {number.format(m.volume)}{" "}
            {tr("kg Volumen")}
          </T>
          <Hint>{m.exercises.map((v) => tr(de(v))).join(", ")}</Hint>
          {!!week.length && (
            <>
              <T>{tr("Sätze der letzten 7 Tage")}</T>
              <View style={{ flexDirection: "row", gap: 3 }}>
                {week.map((d) => (
                  <View
                    key={d.iso}
                    accessible
                    accessibilityLabel={
                      display(d.iso) + ": " + d.sets + " " + tr("Sätze")
                    }
                    style={{
                      flex: 1,
                      alignItems: "center",
                      paddingVertical: 8,
                      backgroundColor: d.sets ? "#352012" : palette.background,
                      borderRadius: 8,
                    }}
                  >
                    <Hint>{d.label}</Hint>
                    <Text
                      style={{
                        fontWeight: "800",
                        color: d.sets ? palette.accent : palette.muted,
                      }}
                    >
                      {d.sets}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      ) : (
        <Hint>
          {tr("Für diese Gruppe fehlen im Zeitraum Daten zur Erholung.")}
        </Hint>
      )}
      <Hint>{tr("Pause in Kalendertagen, kein Messwert für Erholung.")}</Hint>
      {report.as_of && (
        <Hint>
          {tr("Stand")} {display(report.as_of)}
        </Hint>
      )}
    </Card>
  );
}
