import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { Client, endpoint, iphoneEndpoint } from "./client";

const key = "fittrack.session.v1";
export const setupOnDevice =
  Platform.OS === "ios" && process.env.EXPO_PUBLIC_IPHONE_SETUP === "1";
export const serverKey = "fittrack.iphone.server";
export function savedServer() {
  const value = SecureStore.getItem(serverKey);
  return value ? iphoneEndpoint(value) : "";
}
export function session(changed: (signed: boolean) => void) {
  const raw = setupOnDevice
    ? savedServer()
    : process.env.EXPO_PUBLIC_API_URL ||
      (__DEV__
        ? Platform.OS === "android"
          ? "http://10.0.2.2:8000/api/v1"
          : "http://127.0.0.1:8000/api/v1"
        : "");
  if (!raw) throw Error("API-Adresse fehlt.");
  const base = endpoint(raw, __DEV__);
  return new Client(
    base,
    Platform.OS === "web"
      ? { get: async () => null, store: async () => {}, clear: async () => {} }
      : {
          device: async () =>
            JSON.parse(
              (await SecureStore.getItemAsync("push.subscription")) ?? "null",
            )?.id,
          get: () => SecureStore.getItemAsync(key),
          store: (value) =>
            SecureStore.setItemAsync(key, value, {
              keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
            }),
          clear: async () => {
            await SecureStore.deleteItemAsync(key);
            await SecureStore.deleteItemAsync("push.subscription");
            await (await import("./activity")).disconnect();
          },
        },
    changed,
    expoFetch as unknown as typeof fetch,
  );
}
