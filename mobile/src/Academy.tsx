import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { useIsFocused } from "@react-navigation/native";
import { Button, Card, Hint, Row, T } from "./ui";
import { useLanguage } from "./Language";
import { getClip } from "../../frontend/src/api/motions";
import { names, type Targets } from "../../frontend/src/api/load";
import license from "../academy/license.json";

type MapProps = {
  active: string;
  colors: Record<string, string>;
  select: (value: string) => void;
};
function Model({
  active,
  colors,
  select,
  clip,
  seek,
  speed,
  running,
}: MapProps & {
  clip?: string;
  seek?: number;
  speed?: number;
  running?: boolean;
}) {
  const ref = useRef<WebView<object>>(null);
  const { t } = useLanguage();
  const focused = useIsFocused();
  const [failed, fail] = useState(false);
  const labels = Object.fromEntries(
    [
      "3D-Ansicht",
      "Vorne",
      "Hinten",
      "Vergrößern",
      "Verkleinern",
      "Wird geladen …",
      "3D nicht verfügbar",
    ].map((key) => [key, t(key)]),
  );
  const uri =
    "file:///android_asset/fittrack/" + (clip ? "motion" : "anatomy") + ".html";
  const script =
    "window.update && window.update(" +
    JSON.stringify({
      active,
      colors,
      labels,
      clip,
      seek,
      speed,
      running: focused && running,
    }) +
    ");true;";
  useEffect(() => {
    ref.current?.injectJavaScript(script);
  }, [script]);
  if (failed)
    return (
      <Button
        label={t("3D nicht verfügbar") + " ↻"}
        press={() => fail(false)}
      />
    );
  return (
    <View style={{ height: 418, overflow: "hidden", borderRadius: 16 }}>
      <WebView<object>
        ref={ref}
        source={{ uri }}
        style={{ backgroundColor: "#171717" }}
        originWhitelist={["file://*"]}
        onShouldStartLoadWithRequest={(r) => r.url === uri}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        mixedContentMode="never"
        domStorageEnabled={false}
        setSupportMultipleWindows={false}
        onError={() => fail(true)}
        onRenderProcessGone={() => fail(true)}
        onLoad={() => ref.current?.injectJavaScript(script)}
        onMessage={(e) => {
          const key = e.nativeEvent.data;
          if (!clip && Object.hasOwn(names, key)) select(key);
        }}
      />
    </View>
  );
}
export function Anatomy(props: MapProps) {
  const [show, toggle] = useState(false);
  return (
    <>
      <Model {...props} />
      <Button
        label="Z-Anatomy · BodyParts3D © DBCLS · CC BY-SA 4.0"
        press={() => toggle(!show)}
      />
      {show && <Hint>{license}</Hint>}
    </>
  );
}
export function ExercisePreview({ targets }: { targets: Targets }) {
  const { t } = useLanguage();
  const clip = getClip(targets.movement);
  const [active, select] = useState(""),
    [running, play] = useState(true),
    [speed, rate] = useState(1),
    [seek, jump] = useState(0);
  const colors = Object.fromEntries([
    ...targets.primary.map((k) => [k, "#ff6b00"]),
    ...targets.secondary.map((k) => [k, "#38bdf8"]),
  ]);
  function go(v: number) {
    jump((old) => (old === v ? v + Number.EPSILON : v));
  }
  return (
    <>
      {clip ? (
        <>
          <Model
            clip={clip.src}
            colors={{}}
            active=""
            select={select}
            running={running}
            speed={speed}
            seek={seek}
          />
          <Row>
            <Button
              primary
              label={t(running ? "Pause" : "Abspielen")}
              press={() => play(!running)}
            />
            <Button
              label={t("Wiederholen")}
              press={() => {
                go(0);
                play(true);
              }}
            />
          </Row>
          <Row>
            {[0.25, 0.5, 1, 1.5].map((v) => (
              <Button
                label={v + "×"}
                key={v}
                primary={speed === v}
                press={() => rate(v)}
              />
            ))}
          </Row>
          <Row>
            {clip.phases.map((v, i) => (
              <Button
                key={i}
                label={t(["01 Start", "02 Bewegung", "03 Abschluss"][i])}
                press={() => {
                  go(v);
                  play(false);
                }}
              />
            ))}
          </Row>
          <Hint>
            {t("Orientierung · Prüfung durch Fachpersonal ausstehend") +
              " · " +
              clip.credit}
          </Hint>
        </>
      ) : (
        <Hint>{t("Keine geprüfte 3D-Bewegung verfügbar.")}</Hint>
      )}
      <Anatomy
        colors={colors}
        active={active}
        select={(k) => select(k === active ? "" : k)}
      />
      {active && <T>{t(names[active])}</T>}
      {!targets.movement && targets.primary.length > 0 && (
        <Hint>{t("Grobe Zuordnung nach Muskelgruppe")}</Hint>
      )}
      {!targets.primary.length && <Hint>{t("Ohne Zuordnung")}</Hint>}
      {[targets.primary, targets.secondary].map(
        (keys, i) =>
          keys.length > 0 && (
            <Card
              key={i}
              title={(i ? "🔵 " : "🟠 ") + t(i ? "Nebenmuskel" : "Hauptmuskel")}
            >
              <Row>
                {keys.map((k) => (
                  <Button
                    key={k}
                    label={t(names[k])}
                    primary={active === k}
                    press={() => select(active === k ? "" : k)}
                  />
                ))}
              </Row>
            </Card>
          ),
      )}
    </>
  );
}
