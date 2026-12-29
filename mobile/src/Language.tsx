import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Modal, Pressable, Text, ScrollView, View } from "react-native";
import * as SecureStore from "expo-secure-store";
import {
  languages,
  codes,
  languageKey,
  validLanguage,
  translator,
  type Language,
} from "../../frontend/src/api/languages";
const LanguageContext = createContext<{
  lang: Language;
  change: (lang: Language) => void;
}>({ lang: "de", change: () => {} });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Language>("de");
  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(languageKey)
      .then((v) => {
        if (active) set(validLanguage(v));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  function change(next: Language) {
    set(next);
    void SecureStore.setItemAsync(languageKey, next).catch(() => {});
  }
  return (
    <LanguageContext.Provider value={{ lang, change }}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  const { lang, change } = useContext(LanguageContext);
  return { lang, change, t: translator(lang) };
}
export function LanguageButton() {
  const { lang, change, t } = useLanguage();
  const [open, show] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Sprache") + " · " + languages[lang]}
        onPress={() => show(true)}
        style={{ padding: 12, minHeight: 44 }}
      >
        <Text style={{ color: "#ff9a3d", fontWeight: "800" }}>
          ◎ {lang.toUpperCase()}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => show(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#000b",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <ScrollView
            style={{
              width: "100%",
              maxWidth: 360,
              alignSelf: "center",
              flexGrow: 0,
              backgroundColor: "#171717",
              borderRadius: 18,
            }}
            contentContainerStyle={{ padding: 18 }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 20,
                fontWeight: "800",
                marginBottom: 10,
              }}
            >
              {t("Sprache")}
            </Text>
            {codes.map((c) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected: c === lang }}
                onPress={() => {
                  change(c);
                  show(false);
                }}
                style={{ minHeight: 48, justifyContent: "center" }}
              >
                <Text
                  style={{
                    fontSize: 17,
                    color: c === lang ? "#ff9a3d" : "#f5f5f5",
                  }}
                >
                  {languages[c]} {c === lang ? "✓" : ""}
                </Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => show(false)}
              style={{ paddingVertical: 16 }}
            >
              <Text style={{ color: "#ff9a3d" }}>{t("Schließen")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
