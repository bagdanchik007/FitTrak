import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import {
  explanation,
  zones,
  overview,
  regionLabel,
  restLabel,
  type MuscleReport,
} from "../../frontend/src/api/muscles";
import { Card, Hint, Row, T, date, fmt, palette, styles } from "./ui";
import { pictures } from "./pictures";
import { de } from "./Training";

export function MuscleOverview({ report }: { report: MuscleReport }) {
  const [selected, select] = useState("");
  const {
    key,
    groups,
    byGroup,
    muscle: m,
    image,
    last,
    week,
  } = overview(report, selected);
  return (
    <Card title="Belastung & Erholung">
      <Hint>
        Wähle eine Muskelgruppe im Bild oder in der Liste. Orange zeigt deine
        Auswahl.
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
              accessibilityLabel={regionLabel(group, de)}
              accessibilityHint={restLabel(item)}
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
                {regionLabel(group, de)}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 13 }}>
                {restLabel(item)}
              </Text>
            </Pressable>
          );
        })}
      </Row>
      <Text accessibilityLiveRegion="polite" style={styles.title}>
        {regionLabel(key, de)} · {restLabel(m)}
      </Text>
      {m ? (
        <View style={{ gap: 10 }}>
          {last && <Hint>Letzte Einheit am {date(last)}</Hint>}
          <T>
            {m.sets} {m.sets === 1 ? "Satz" : "Sätze"} · {fmt(m.volume)} kg
            Volumen
          </T>
          <Hint>{m.exercises.map((v) => de(v)).join(", ")}</Hint>
          {!!week.length && (
            <>
              <T>Sätze der letzten 7 Tage</T>
              <View style={{ flexDirection: "row", gap: 3 }}>
                {week.map((d) => (
                  <View
                    key={d.iso}
                    accessible
                    accessibilityLabel={date(d.iso) + ": " + d.sets + " Sätze"}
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
        <Hint>Für diese Gruppe fehlen im Zeitraum Daten zur Erholung.</Hint>
      )}
      <Hint>{explanation}</Hint>
      {report.as_of && <Hint>Stand {date(report.as_of)}</Hint>}
    </Card>
  );
}
