import { useLanguage } from "./Language";
import * as Haptics from "expo-haptics";
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import type { Client } from "./client";

export const Session = createContext<Client | null>(null);
export function useApi() {
  const c = useContext(Session);
  if (!c) throw Error("Sitzung fehlt");
  return c;
}
export const palette = {
  background: "#0a0a0a",
  surface: "#171717",
  brand: "#ff6b00",
  accent: "#ff9a3d",
  ink: "#f5f5f5",
  muted: "#a3a3a3",
  border: "#292929",
};
export const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 12,
  },
  text: { fontSize: 16, lineHeight: 24, color: palette.ink, flexShrink: 1 },
  muted: { color: palette.muted, fontSize: 14, lineHeight: 21, flexShrink: 1 },
  title: {
    fontSize: 20,
    letterSpacing: -0.5,
    fontWeight: "800",
    color: palette.ink,
    flexShrink: 1,
  },
  input: {
    backgroundColor: palette.background,
    borderColor: "#444444",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    minHeight: 48,
    color: "white",
    fontSize: 16,
  },
  button: {
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    flexShrink: 1,
    backgroundColor: palette.border,
  },
});
type Children = { children: React.ReactNode };
export function T({ children }: { children: React.ReactNode }) {
  return <Text style={styles.text}>{children}</Text>;
}
export function Hint({ children }: Children) {
  return <Text style={styles.muted}>{children}</Text>;
}
export function Row({ children }: Children) {
  return <View style={styles.row}>{children}</View>;
}
export function Card({ children, title }: { title?: string } & Children) {
  return (
    <View style={styles.card}>
      {title && (
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            { borderLeftWidth: 3, borderColor: palette.brand, paddingLeft: 10 },
          ]}
        >
          {title}
        </Text>
      )}
      {children}
    </View>
  );
}
export function Button({
  label,
  press,
  primary,
  disabled,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const { t: tr } = useLanguage();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        void Haptics.selectionAsync().catch(() => {});
        press();
      }}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: palette.brand },
        { opacity: disabled ? 0.5 : pressed ? 0.72 : 1 },
      ]}
    >
      <Text
        style={{
          fontWeight: "700",
          textAlign: "center",
          fontSize: 15,
          color: primary ? "#0a0a0a" : "#f5f5f5",
        }}
      >
        {tr(label)}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  numeric,
  ...props
}: TextInputProps & { label: string; numeric?: boolean }) {
  const { t: tr } = useLanguage();

  const [focused, focus] = useState(false);
  return (
    <View style={{ gap: 5, minWidth: 0 }}>
      <Hint>{tr(label)}</Hint>
      <TextInput
        accessibilityLabel={tr(label)}
        placeholderTextColor="#a3a3a3"
        keyboardType={numeric ? "decimal-pad" : "default"}
        selectionColor={palette.accent}
        {...props}
        style={[
          styles.input,
          props.style,
          focused && { borderColor: palette.brand },
        ]}
        onFocus={(e) => {
          focus(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          focus(false);
          props.onBlur?.(e);
        }}
      />
    </View>
  );
}
export function Choice({
  values,
  value,
  change,
}: {
  values: string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <Row>
      {values.map((v) => (
        <Button
          key={v}
          label={v}
          primary={value === v}
          press={() => change(v)}
        />
      ))}
    </Row>
  );
}
export const fmt = (n: number) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
export const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
export const date = (iso: string) =>
  iso.slice(0, 10).split("-").reverse().join(".");
export function number(text: string, min = 0, max = 20000) {
  const n = Number(text.replace(",", "."));
  if (!text.trim() || !Number.isFinite(n) || n < min || n > max)
    throw Error(
      "Bitte eine Zahl zwischen " +
        fmt(min) +
        " und " +
        fmt(max) +
        " eingeben.",
    );
  return n;
}
export function Meter({
  label,
  value,
  goal,
  unit = "",
  color = palette.brand,
}: {
  label: string;
  value: number;
  goal?: number | null;
  unit?: string;
  color?: string;
}) {
  const { t: tr } = useLanguage();

  return (
    <View style={{ gap: 7 }}>
      <Row>
        {!!goal && (
          <View style={{ width: 40, height: 40 }}>
            {Array.from({ length: 32 }, (_, i) => (
              <View
                key={i}
                style={{
                  position: "absolute",
                  left: 19,
                  top: 0,
                  width: 2,
                  height: 40,
                  transform: [{ rotate: i * 11.25 + "deg" }],
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 2,
                    backgroundColor:
                      i < (32 * value) / goal ? color : palette.border,
                  }}
                />
              </View>
            ))}
          </View>
        )}
        <Hint>{tr(label)}</Hint>
        <Text style={{ ...styles.text, color, fontWeight: "700" }}>
          {fmt(value)}
          {goal ? " / " + fmt(goal) : ""} {unit}
        </Text>
      </Row>
      {!!goal && (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={tr(label)}
          accessibilityValue={{ min: 0, max: goal, now: Math.min(goal, value) }}
          style={{
            height: 8,
            backgroundColor: palette.border,
            borderRadius: 4,
          }}
        >
          <View
            style={{
              height: 8,
              width: (Math.min(100, (100 * value) / goal) +
                "%") as `${number}%`,
              backgroundColor: color,
              borderRadius: 4,
            }}
          />
        </View>
      )}
    </View>
  );
}
export function useAction() {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [notice, say] = useState("");
  const lock = useRef(false);
  async function run(task: () => Promise<unknown>, message = "") {
    if (lock.current) return false;
    lock.current = true;
    wait(true);
    fail("");
    say("");
    try {
      await task();
      say(message);
      return true;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Aktion fehlgeschlagen.");
      return false;
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return { busy, error, notice, run };
}
export function useData<D>(key: string, loader: (c: Client) => Promise<D>) {
  const api = useApi(),
    action = useAction();
  const current = useRef(loader);
  React.useLayoutEffect(() => {
    current.current = loader;
  }, [loader]);
  const [state, set] = useState<{ data: D; offline: boolean; key: string }>();
  const [loading, wait] = useState(true),
    [failure, fail] = useState("");
  const seq = useRef(0);
  const reload = useCallback(async () => {
    const n = ++seq.current;
    wait(true);
    fail("");
    try {
      const result = await api.read(key, () => current.current(api));
      if (seq.current === n) set({ ...result, key });
    } catch (e) {
      if (seq.current === n)
        fail(e instanceof Error ? e.message : "Laden fehlgeschlagen.");
    } finally {
      if (seq.current === n) wait(false);
    }
  }, [api, key]);
  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        seq.current++;
      };
    }, [reload]),
  );
  const active = state?.key === key ? state : undefined;
  async function save(task: () => Promise<unknown>, message = "Gespeichert.") {
    return action.run(async () => {
      if (active?.offline)
        throw Error("Offline sind keine Änderungen möglich.");
      await task();
      await reload();
    }, message);
  }
  return {
    ...action,
    api,
    save,
    reload,
    loading,
    data: active?.data,
    offline: active?.offline,
    error: action.error || failure,
  };
}
type Status = {
  busy: boolean;
  error: string;
  notice: string;
  loading?: boolean;
  reload?: () => Promise<void>;
  offline?: boolean;
};
export function Feedback({ s }: { s: Status }) {
  const { t: tr } = useLanguage();

  return (
    <>
      {(s.loading || s.busy) && (
        <ActivityIndicator
          color={palette.brand}
          accessibilityLabel={tr("Wird geladen")}
        />
      )}
      {s.offline && (
        <T>
          {tr(
            "Offline · letzter geladener Stand. Zum Aktualisieren nach unten ziehen.",
          )}
        </T>
      )}
      {!!s.error && (
        <Text
          accessibilityRole="alert"
          style={{ ...styles.text, color: "#ffacb7" }}
        >
          {tr(s.error)}
        </Text>
      )}
      {!!s.notice && (
        <Text
          accessibilityLiveRegion="polite"
          style={{ ...styles.text, color: palette.brand }}
        >
          {tr(s.notice)}
        </Text>
      )}
      {!!s.error && s.reload && (
        <Button label={tr("Erneut laden")} press={s.reload} />
      )}
    </>
  );
}
export function Page({ s, children }: { s?: Status } & Children) {
  const { width } = useWindowDimensions();
  return (
    <SafeAreaView
      edges={["left", "right", "bottom"]}
      style={{ flex: 1, backgroundColor: palette.background }}
    >
      <KeyboardAvoidingView style={styles.flex} keyboardVerticalOffset={92}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            s?.reload ? (
              <RefreshControl
                colors={[palette.brand]}
                tintColor={palette.brand}
                refreshing={!!s.loading}
                onRefresh={s.reload}
              />
            ) : undefined
          }
          contentContainerStyle={{
            alignSelf: "center",
            width: "100%",
            maxWidth: 820,
            padding: width < 360 ? 12 : 20,
            gap: 16,
            paddingBottom: 54,
          }}
        >
          {s && <Feedback s={s} />}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
