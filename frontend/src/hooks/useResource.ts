import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api/client";

export function useResource<T>(loader: () => Promise<T>, key = "") {
  const [data, set] = useState<T>();
  const [pending, wait] = useState(true);
  const [saving, busy] = useState(false);
  const [error, fail] = useState("");
  const [notice, notify] = useState("");
  const seq = useRef(0);
  async function reload() {
    const current = ++seq.current;
    wait(true);
    fail("");
    try {
      const result = await loader();
      if (seq.current === current) set(result);
    } catch (e) {
      if (seq.current === current)
        fail(e instanceof Error ? e.message : "Laden fehlgeschlagen.");
    } finally {
      if (seq.current === current) wait(false);
    }
  }
  useEffect(() => {
    set(undefined);
    notify("");
    reload();
    return () => {
      seq.current++;
    };
  }, [key]);
  async function act(task: () => Promise<unknown>, message: string) {
    if (saving) return false;
    busy(true);
    fail("");
    notify("");
    try {
      await task();
      notify(message);
      await reload();
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Speichern fehlgeschlagen.");
      return false;
    } finally {
      busy(false);
    }
  }
  return { data, pending, saving, act, reload, error, notice, fail };
}
export const send = <T = unknown>(
  url: string,
  method: string,
  body?: unknown,
) =>
  apiFetch<T>(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
