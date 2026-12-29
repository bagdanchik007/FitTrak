import { useLanguage } from "./Language";
import { Fragment, useState, type ReactNode, useEffect } from "react";
import {
  labels,
  initial,
  readOrder,
  move,
  type Section,
} from "../../frontend/src/api/dashboardOrder";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { Card, Row, Button, Hint } from "./ui";

export function DashboardOrder({
  account,
  blocks,
}: {
  account: string;
  blocks: Record<Section, ReactNode>;
}) {
  const { t: tr } = useLanguage();
  const storage = account + ".order";
  const [error, fail] = useState(false);
  const [order, set] = useState(initial),
    [open, show] = useState(false),
    [busy, wait] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const v =
          Platform.OS === "web"
            ? localStorage.getItem(storage)
            : await SecureStore.getItemAsync(storage);
        if (active) set(readOrder(v));
      } catch {
        if (active) fail(true);
      } finally {
        if (active) wait(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [storage]);
  async function update(next: Section[]) {
    wait(true);
    try {
      const v = JSON.stringify(next);
      if (Platform.OS === "web") localStorage.setItem(storage, v);
      else await SecureStore.setItemAsync(storage, v);
      set(next);
      fail(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Button label={tr("Übersicht anpassen")} press={() => show(!open)} />
      {open && (
        <Card title={tr("Übersicht anpassen")}>
          {order.map((id, i) => (
            <Fragment key={id}>
              <Hint>{tr(labels[id])}</Hint>
              <Row>
                {([-1, 1] as const).map((delta) => (
                  <Button
                    key={delta}
                    label={tr(delta < 0 ? "Nach oben" : "Nach unten")}
                    disabled={busy || !order[i + delta]}
                    press={() => update(move(order, i, delta))}
                  />
                ))}
              </Row>
            </Fragment>
          ))}
          <Button
            disabled={busy}
            label={tr("Reihenfolge zurücksetzen")}
            press={() => update(initial)}
          />
        </Card>
      )}
      {error && (
        <Hint>
          {tr("Einstellungen konnten nicht geladen oder gespeichert werden.")}
        </Hint>
      )}
      {order.map((id) => (
        <Fragment key={id}>{blocks[id]}</Fragment>
      ))}
    </>
  );
}
