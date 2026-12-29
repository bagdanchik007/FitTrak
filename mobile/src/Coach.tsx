import { useLanguage } from "./Language";
import React, {
  useState,
  useRef,
  useEffect,
  useSyncExternalStore,
} from "react";
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { marked } from "marked";
import { setStringAsync } from "expo-clipboard";
import { ChatSession } from "../../frontend/src/api/chat";
import { palette, useApi } from "./ui";

function Answer({ text, color }: { text: string; color: string }) {
  const style = { color, fontSize: 16, lineHeight: 24 };
  const clean = (s: string) => s.replace(/\*\*(.*?)\*\*/g, "$1");
  return (
    <>
      {marked.lexer(text).map((token, i) => {
        if (token.type === "space") return null;
        if (token.type === "table")
          return (
            <ScrollView horizontal key={i}>
              <View>
                {[token.header, ...token.rows].map((row, r) => (
                  <View key={r} style={{ flexDirection: "row" }}>
                    {row.map((cell: { text: string }, c: number) => (
                      <Text
                        key={c}
                        selectable
                        style={{
                          ...style,
                          width: 142,
                          borderColor: "#777",
                          borderWidth: 0.5,
                          padding: 7,
                          fontWeight: r ? "400" : "700",
                        }}
                      >
                        {clean(cell.text)}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          );
        if (token.type === "list")
          return (
            <View key={i}>
              {token.items.map((item: { text: string }, k: number) => (
                <Text selectable style={style} key={k}>
                  {token.ordered ? k + 1 + ". " : "• "}
                  {clean(item.text)}
                </Text>
              ))}
            </View>
          );
        const heading = token.type === "heading";
        return (
          <Text
            selectable
            key={i}
            style={{
              ...style,
              fontWeight: heading ? "700" : "400",
              fontSize: heading ? 20 : 16,
            }}
          >
            {clean(heading ? token.text : token.raw.trim())}
          </Text>
        );
      })}
    </>
  );
}
export function Coach() {
  const { t: tr } = useLanguage();

  const api = useApi();
  const [session] = useState(
    () =>
      new ChatSession(
        (path, method) => api.api(path, method),
        (body) => api.api("/ai/coach", "POST", body),
      ),
  );
  const s = useSyncExternalStore(session.subscribe, session.snapshot);
  const [history, show] = useState(false),
    [copied, mark] = useState(-1);
  const [light, toggle] = useState(false);
  const color = light ? "#171717" : palette.ink,
    card = light ? "#fff0e2" : palette.surface,
    accent = light ? "#a54300" : palette.brand;
  const feed = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    void session.load();
  }, [session]);
  const messages = s.chat?.messages ?? [];
  const button = (label: string, action: () => void, disabled = s.busy) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={action}
      style={{
        minHeight: 44,
        maxWidth: "100%",
        opacity: disabled ? 0.5 : 1,
        justifyContent: "center",
        paddingHorizontal: 9,
        borderRadius: 12,
        backgroundColor: card,
      }}
    >
      <Text style={{ color: accent, fontWeight: "600" }}>{tr(label)}</Text>
    </Pressable>
  );
  const row = {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 6,
  };
  return (
    <SafeAreaView
      edges={["bottom", "left", "right"]}
      style={{
        flex: 1,
        backgroundColor: light ? "#fffaf5" : palette.background,
      }}
    >
      <KeyboardAvoidingView
        keyboardVerticalOffset={94}
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 820,
          alignSelf: "center",
          padding: 12,
          gap: 8,
        }}
      >
        <View style={row}>
          {button("+ " + tr("Neuer Chat"), () => {
            show(false);
            session.open("");
          })}
          {button(tr(light ? "Dunkel" : "Hell"), () => toggle(!light))}
          {button(history ? tr("Zurück") : tr("Verlauf"), () => show(!history))}
          {!!s.chat?.id &&
            button(tr("Löschen"), () =>
              Alert.alert(
                tr("Chat löschen?"),
                tr("Dieser Verlauf wird dauerhaft entfernt."),
                [
                  { text: tr("Abbrechen") },
                  {
                    text: tr("Löschen"),
                    style: "destructive",
                    onPress: () => {
                      void session.remove();
                    },
                  },
                ],
              ),
            )}
        </View>
        {!!s.error && (
          <View>
            <Text accessibilityRole="alert" style={{ color }}>
              {tr(s.error)}
            </Text>
            {button(tr("Neu laden"), () =>
              s.chat?.id ? session.open(s.chat.id) : session.load(),
            )}
          </View>
        )}
        {history ? (
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            {!s.list.length && (
              <Text style={{ color }}>{tr("Noch keine Chats.")}</Text>
            )}
            {s.list.map((c) => (
              <View key={c.id}>
                {button(c.title, () => {
                  show(false);
                  session.open(c.id);
                })}
              </View>
            ))}
          </ScrollView>
        ) : (
          <>
            <ScrollView
              ref={feed}
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => feed.current?.scrollToEnd()}
              contentContainerStyle={{ gap: 16, paddingVertical: 14 }}
            >
              {!messages.length && (
                <>
                  <Text style={{ fontWeight: "800", fontSize: 26, color }}>
                    {tr("Was hast du heute vor?")}
                  </Text>
                  {[
                    tr("Ein schnelles Abendessen mit 35 g Eiweiß"),
                    tr("Erstelle einen Trainingsplan für drei Tage"),
                  ].map((t) => (
                    <View key={t}>
                      {button(t, () => session.change({ draft: t }))}
                    </View>
                  ))}
                </>
              )}
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <Text
                    key={i}
                    selectable
                    style={{
                      color,
                      alignSelf: "flex-end",
                      maxWidth: "90%",
                      backgroundColor: card,
                      padding: 14,
                      borderRadius: 16,
                      fontSize: 16,
                    }}
                  >
                    {m.content}
                  </Text>
                ) : (
                  <View key={i} style={{ gap: 10 }}>
                    <Text style={{ color: accent, fontWeight: "700" }}>
                      FitTrack
                    </Text>
                    <Answer text={m.content} color={color} />
                    <View style={row}>
                      {button(
                        tr(copied === i ? "Kopiert" : "Kopieren"),
                        async () => {
                          try {
                            await setStringAsync(m.content);
                            mark(i);
                            setTimeout(() => mark(-1), 2000);
                          } catch {
                            Alert.alert(tr("Bitte Text manuell auswählen."));
                          }
                        },
                      )}
                      {i === messages.length - 1 &&
                        button(
                          tr("Neu generieren"),
                          () => session.send(true),
                          s.busy || !s.provider,
                        )}
                    </View>
                  </View>
                ),
              )}
              {s.busy && (
                <ActivityIndicator
                  color={accent}
                  accessibilityLabel={tr("Lädt")}
                />
              )}
            </ScrollView>
            <Text style={{ color, fontSize: 12 }}>
              {s.provider
                ? s.provider +
                  " " +
                  tr(
                    "erhält die Nachricht und den jüngsten Verlauf, auch zuvor geteilte Angaben. Keine Diagnosen.",
                  ) +
                  " " +
                  tr("FitTrack löscht Chats 90 Tage nach der letzten Antwort.")
                : s.busy
                  ? tr("Verbinde …")
                  : tr("KI nicht eingerichtet.")}
            </Text>
            {button(
              (s.fitness ? "✓ " : "") +
                tr(
                  "Einmal Tagesziele, Mahlzeiten, Aktivität und Gewicht teilen",
                ),
              () => session.change({ fitness: !s.fitness }),
            )}
            {messages.length >= 200 ? (
              <Text style={{ color }}>
                {tr("Chat voll. Bitte neuen Chat starten.")}
              </Text>
            ) : (
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <TextInput
                  accessibilityLabel={tr("Nachricht")}
                  placeholder={tr("Nachricht an FitTrack …")}
                  placeholderTextColor={color}
                  multiline
                  maxLength={2000}
                  editable={!s.busy}
                  style={{
                    color,
                    flex: 1,
                    minHeight: 48,
                    maxHeight: 100,
                    fontSize: 16,
                    padding: 10,
                    borderRadius: 14,
                    backgroundColor: card,
                  }}
                  value={s.draft}
                  onChangeText={(draft) => session.change({ draft })}
                />
                {button(
                  tr("Senden"),
                  () => session.send(),
                  s.busy || !s.provider || !s.draft.trim(),
                )}
              </View>
            )}
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
