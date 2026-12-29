import { getAccessToken } from "../lib/auth";
import { apiFetch } from "./client";

export function fetchLiveStatus(): Promise<{
  active: boolean;
  session: Record<string, unknown> | null;
}> {
  return apiFetch("/live-session/status");
}

export function openLiveSessionSocket(): WebSocket | null {
  const token = getAccessToken();
  if (!token) return null;
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  const host = import.meta.env.VITE_WS_HOST ??
    new URL(import.meta.env.VITE_API_BASE || "/api/v1", window.location.origin).host;
  const url = `${proto}://${host}/api/v1/ws/live-session`;
  return new WebSocket(url, ["fittrack", token]);
}
