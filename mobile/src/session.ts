import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { Client, apiBase } from "./client";

const key = "fittrack.session.v1";
export function session(changed: (signed: boolean) => void) {
  const usb = process.env.EXPO_PUBLIC_FITTRACK_USB === "1";
  const raw =
    process.env.EXPO_PUBLIC_API_URL ||
    (__DEV__ && !usb
      ? Platform.OS === "android"
        ? "http://10.0.2.2:8000/api/v1"
        : "http://127.0.0.1:8000/api/v1"
      : "");
  const base = apiBase(raw, __DEV__, usb);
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
