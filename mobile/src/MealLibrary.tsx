import { useLanguage } from "./Language";
import { useState } from "react";
import {
  root,
  portion,
  summary,
  search,
  toggle,
  applyLabel,
  type Entry,
  type Template,
} from "../../frontend/src/api/mealTemplates";
import { Alert } from "react-native";
import { Card, Row, Field, Button, Hint, T, Feedback, useData } from "./ui";
type Props = {
  day: string;
  meals: Entry[];
  save: (task: () => Promise<unknown>, message?: string) => Promise<boolean>;
};
export function MealLibrary(props: Props) {
  const { t: tr } = useLanguage();

  const [open, show] = useState(false);
  return (
    <Card>
      <Button
        label={"" + tr("Vorlagen & Favoriten") + " " + (open ? "−" : "+")}
        press={() => show(!open)}
      />
      {open && <Library {...props} />}
    </Card>
  );
}
function Library({ day, meals, save }: Props) {
  const { t: tr } = useLanguage();

  const s = useData("meal-templates", (c) => c.api<Template[]>(root));
  const [adding, setAdding] = useState(false);
  const act = s.save,
    request = s.api.api.bind(s.api),
    busy = s.busy || adding || s.offline;
  async function apply(path: string) {
    setAdding(true);
    try {
      await save(() => request(path, "POST"), "Im Tagebuch eingetragen.");
    } finally {
      setAdding(false);
    }
  }
  const [name, setName] = useState(""),
    [q, setQ] = useState(""),
    [ids, select] = useState<string[]>([]);
  const meal_ids = ids.filter((id) => meals.some((m) => m.id === id));
  const invalid =
    busy || !meal_ids.length || meal_ids.length > 30 || !name.trim();
  async function create() {
    if (
      await act(
        () => request(root, "POST", { day, meal_ids, name }),
        "Vorlage gespeichert.",
      )
    ) {
      select([]);
      setName("");
      setQ("");
    }
  }
  const rows = search(s.data ?? [], q);
  return (
    <>
      <Feedback s={s} />
      {meals.length ? (
        <>
          <T>{tr("Aus Tagesprotokoll erstellen")}</T>
          <Hint>{tr("Wähle bis zu 30 Einträge.")}</Hint>
          {meals.map((m) => (
            <Button
              key={m.id}
              primary={ids.includes(m.id)}
              label={(ids.includes(m.id) ? "✓ " : "+ ") + portion(m, tr)}
              press={() => select(toggle(ids, m.id))}
            />
          ))}
          <Field
            label={tr("Vorlagenname")}
            maxLength={100}
            value={name}
            onChangeText={setName}
          />
          <Button
            label={tr("Vorlage speichern")}
            disabled={invalid}
            press={create}
          />
        </>
      ) : (
        <Hint>
          {tr("Erfasse eine Mahlzeit, um sie als Vorlage zu speichern.")}
        </Hint>
      )}
      {!!s.data?.length && (
        <Field label={tr("Vorlagen suchen")} value={q} onChangeText={setQ} />
      )}
      {s.data && !rows.length && (
        <Hint>{q ? tr("Keine Treffer.") : tr("Noch keine Vorlagen.")}</Hint>
      )}
      {rows.map((m) => {
        const path = root + "/" + m.id;
        return (
          <Card key={m.id} title={(m.favorite ? "★ " : "") + m.name}>
            <T>{summary(m, tr)}</T>
            {m.items.map((item, i) => (
              <Hint key={i}>{portion(item, tr)}</Hint>
            ))}
            <Button
              primary
              disabled={busy}
              label={tr(applyLabel(day))}
              press={() => apply(path + "/apply/" + day)}
            />
            <Row>
              <Button
                disabled={busy}
                label={m.favorite ? tr("Favorit entfernen") : tr("Als Favorit")}
                press={() =>
                  act(
                    () => request(path, "PATCH", { favorite: !m.favorite }),
                    "Favoriten aktualisiert.",
                  )
                }
              />
              <Button
                disabled={busy}
                label={tr("Vorlage löschen")}
                press={() =>
                  Alert.alert(
                    tr("Nur die Vorlage löschen?"),
                    tr("Tagebucheinträge bleiben erhalten."),
                    [
                      { text: tr("Abbrechen") },
                      {
                        text: tr("Löschen"),
                        onPress: () =>
                          void act(
                            () => request(path, "DELETE"),
                            "Vorlage gelöscht.",
                          ),
                      },
                    ],
                  )
                }
              />
            </Row>
          </Card>
        );
      })}
    </>
  );
}
