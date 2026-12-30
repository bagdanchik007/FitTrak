import React, { useState } from "react";
import { Anatomy } from "./Academy";
import { catalog, de } from "./Training";
import {
  names,
  recommend,
  band,
  type Report,
} from "../../frontend/src/api/load";
import { useNav } from "./routes";
import { useLanguage } from "./Language";
import { Button, Row, Feedback, Hint, T, Card, useData } from "./ui";
export function LoadLab() {
  const [open, toggle] = useState(false);
  const { t } = useLanguage();
  return (
    <>
      <Button
        label={(open ? "−" : "+") + " 3D · " + t("Muskelbelastung")}
        press={() => toggle(!open)}
      />
      {open && <Analysis />}
    </>
  );
}
function Analysis() {
  const { t, lang } = useLanguage();
  const nav = useNav();
  const [period, range] = useState("30"),
    [active, select] = useState(""),
    [gear, choose] = useState(""),
    [limit, more] = useState(3);
  const state = useData("load-" + period, (c) =>
    c.api<Report>("/progress/muscle-load?days=" + period),
  );
  const list = useData("catalog", catalog);
  const favorites = useData("academy-favorites", (c) =>
    c.api<{ exercise_id: string }[]>("/favorites"),
  );
  const preferred = new Set(favorites.data?.map((x) => x.exercise_id));
  const rows = state.data?.muscles ?? [];
  const current = rows.find((x) => x.group === active) ?? rows[0];
  const colors = Object.fromEntries(
    rows.map((x) => [x.group, band(x.score)[0]]),
  );
  const items = current
    ? recommend(list.data ?? [], current, preferred, gear)
    : [];
  const fmt = (n: number | null) =>
    n?.toLocaleString(lang, { maximumFractionDigits: 2 }) ?? "—";
  return (
    <Card title={t("Muskelbelastung")}>
      <Row>
        {["7", "30", "90", "all"].map((p) => (
          <Button
            key={p}
            primary={p === period}
            label={p === "all" ? t("Gesamtzeitraum") : p + " " + t("Tage")}
            press={() => range(p)}
          />
        ))}
      </Row>
      <Feedback s={state} />
      {current && (
        <>
          <Anatomy
            colors={colors}
            active={active}
            select={(k) => {
              select(active === k ? "" : k);
              more(3);
            }}
          />
          <Hint>
            {t("Ohne Zuordnung")} · {state.data?.unmapped_sets}
          </Hint>
          <Hint>
            {t(
              "Belastungsschätzung, keine Messung von Wachstum oder Erholung.",
            )}
          </Hint>
          <Row>
            {rows.map((x) => (
              <Button
                key={x.group}
                primary={active === x.group}
                label={t(names[x.group]) + " · " + x.score}
                press={() => {
                  select(x.group);
                  more(3);
                }}
              />
            ))}
          </Row>
          {active && (
            <>
              <T>
                {t(names[current.group]) +
                  " · " +
                  current.score +
                  "/100 · " +
                  t(band(current.score)[1])}
              </T>
              <T>
                {t("Trainingsvolumen") +
                  " " +
                  fmt(current.volume) +
                  " kg · " +
                  current.sets +
                  " " +
                  t("Sätze") +
                  " · " +
                  current.reps +
                  " " +
                  t("Wiederholungen")}
              </T>
              <T>
                {current.exercises.length +
                  " " +
                  t("Übungen") +
                  " · " +
                  current.sessions +
                  " " +
                  t("Trainings") +
                  " · " +
                  current.days +
                  " " +
                  t("Trainingstage")}
              </T>
              <Hint>
                {t("Zuletzt") +
                  " " +
                  (current.last
                    ? new Date(current.last + "T12:00:00").toLocaleDateString(
                        lang,
                      )
                    : "—") +
                  " · " +
                  t("Relative Last") +
                  " " +
                  fmt(current.relative_intensity) +
                  " % · " +
                  t("Ohne Gewichtsangabe") +
                  " " +
                  current.unweighted_sets}
              </Hint>
              <T>{t("Passende Übungen")}</T>
              <Feedback s={list} />
              <Feedback s={favorites} />
              <Row>
                {[
                  "",
                  ...new Set(
                    list.data?.map((x) => x.equipment).filter(Boolean),
                  ),
                ].map((e) => (
                  <Button
                    key={e}
                    primary={e === gear}
                    label={t(e ? de(e) : "Alle")}
                    press={() => {
                      choose(e);
                      more(3);
                    }}
                  />
                ))}
              </Row>
              {items.slice(0, limit).map((x) => (
                <Button
                  key={x.id}
                  label={t(de(x.name)) + " ›"}
                  press={() => nav.push("Übungen", { id: x.id })}
                />
              ))}
              {items.length > limit && (
                <Button
                  label={t("Weitere Übungen")}
                  press={() => more(limit + 3)}
                />
              )}
              {list.data && !items.length && (
                <Hint>{t("Keine passenden Alternativen.")}</Hint>
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
}
