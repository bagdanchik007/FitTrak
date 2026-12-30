import { useLanguage } from "./Language";
import React, { useState } from "react";
import { Image, View } from "react-native";
import * as Picker from "expo-image-picker";
import {
  changeIngredient,
  empty,
  fields,
  labels,
  meal,
  privacy,
  range,
  summary,
  type Estimate,
} from "../../frontend/src/api/photo";
import { Button, Card, Hint, Field, Row, T, useAction, useApi } from "./ui";

export function MealPhoto({
  save,
  category,
}: {
  save: (body: object) => Promise<boolean>;
  category: string;
}) {
  const { t: tr, lang } = useLanguage();

  const s = useAction(),
    api = useApi();
  const [src, pick] = useState<Picker.ImagePickerAsset>(),
    [crop, cut] = useState(false),
    [context, note] = useState(""),
    [draft, set] = useState<Estimate>();
  const body = meal(draft?.items ?? [], category);
  function clear() {
    pick(undefined);
    set(undefined);
    note("");
  }
  async function load(camera: boolean) {
    if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
      throw Error(
        "Kamera in den App-Einstellungen freigeben oder Galerie wählen.",
      );
    const result = await (
      camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
    )({
      mediaTypes: ["images"],
      quality: 0.72,
      base64: true,
      allowsEditing: crop,
      aspect: [1, 1],
    });
    if (result.canceled) return;
    const a = result.assets[0];
    if (!a.base64 || a.base64.length > 5592408)
      throw Error(
        "Bild zu groß. Bitte zuschneiden oder ein kleineres Foto wählen.",
      );
    clear();
    pick(a);
  }
  return (
    <Card title={tr("Mahlzeit per Foto")}>
      <Hint>{tr(privacy)}</Hint>
      <Row>
        <Button
          disabled={s.busy}
          label={tr("Kamera")}
          primary
          press={() => s.run(() => load(true))}
        />
        <Button
          disabled={s.busy}
          label={tr("Galerie")}
          press={() => s.run(() => load(false))}
        />
      </Row>
      <Button
        disabled={s.busy}
        label={
          crop ? tr("✓ Zuschnitt bei Aufnahme") : tr("Zuschnitt aktivieren")
        }
        press={() => cut(!crop)}
      />
      {src && (
        <>
          <Image
            source={{ uri: src.uri }}
            style={{ width: "100%", height: 220, borderRadius: 18 }}
            resizeMode="contain"
            accessibilityLabel={tr("Foto der Mahlzeit")}
          />
          {draft?.questions.map((q, i) => <T key={i}>{q}</T>)}
          <Field
            maxLength={400}
            label={tr("Öl, Mengen und Zubereitung")}
            value={context}
            onChangeText={note}
          />
          <Button
            disabled={s.busy}
            primary
            label={tr("Zustimmen und analysieren")}
            press={() =>
              s.run(async () =>
                set(
                  await api.api<Estimate>("/ai/meal-photo", "POST", {
                    image: src.base64,
                    consent: true,
                    lang,
                    context,
                  }),
                ),
              )
            }
          />
          <Button disabled={s.busy} label={tr("Verwerfen")} press={clear} />
        </>
      )}
      {draft && (
        <>
          <Hint>
            {tr(
              "Schätzung · Werte pro 100 g prüfen. Neue Analyse ersetzt Änderungen.",
            )}
          </Hint>
          {draft.items.map((x, i) => (
            <View key={i} style={{ gap: 8 }}>
              <T>{range(x, lang)}</T>
              {fields.map((k) => (
                <Field
                  key={k}
                  label={tr(labels[k])}
                  numeric={k !== "name"}
                  value={String(x[k])}
                  onChangeText={(v) =>
                    set({
                      ...draft,
                      items: draft.items.map((a, j) =>
                        i === j ? changeIngredient(a, k, v) : a,
                      ),
                    })
                  }
                />
              ))}
              <Button
                label={tr("Entfernen")}
                press={() =>
                  set({
                    ...draft,
                    items: draft.items.filter((_, j) => i !== j),
                  })
                }
              />
            </View>
          ))}
          <Button
            label={tr("+ Zutat ergänzen")}
            press={() => set({ ...draft, items: [...draft.items, empty()] })}
          />
          <T>{summary(body, draft.items, tr, lang)}</T>
          <Button
            disabled={!body || s.busy}
            primary
            label={
              "" +
              tr("Geprüft als") +
              " " +
              category +
              (" " + tr("speichern") + "")
            }
            press={() =>
              s.run(async () => {
                if (
                  body &&
                  (await save({ ...body, submission_id: draft.submission_id }))
                )
                  clear();
              })
            }
          />
        </>
      )}
      <Hint>{s.busy ? tr("Wird verarbeitet …") : tr(s.error)}</Hint>
    </Card>
  );
}
