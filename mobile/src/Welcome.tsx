import { useLanguage, LanguageButton } from "./Language";
import React from "react";
import { Image, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { GuestRoutes } from "./routes";
import { Button, Hint, Page, Row, T, palette, styles } from "./ui";
import { features, intro, teamAlt } from "../../frontend/src/welcome/content";

export function Wordmark({ large = false }: { large?: boolean }) {
  return (
    <Row>
      <View style={{ width: 29, height: 24, justifyContent: "center" }}>
        <View style={{ height: 3, backgroundColor: palette.brand }} />
        {[2, 7, 17, 22].map((left, i) => (
          <View
            key={left}
            style={{
              position: "absolute",
              left,
              width: 5,
              height: i === 0 || i === 3 ? 14 : 22,
              borderWidth: 2,
              borderRadius: 2,
              borderColor: palette.brand,
              backgroundColor: palette.background,
            }}
          />
        ))}
      </View>
      <Text
        style={[
          styles.title,
          { fontWeight: "900", fontSize: large ? 36 : 20, letterSpacing: -1 },
        ]}
      >
        FIT<Text style={{ color: palette.brand }}>TRACK</Text>
      </Text>
    </Row>
  );
}

export function Welcome({
  navigation,
}: NativeStackScreenProps<GuestRoutes, "Willkommen">) {
  const { t: tr } = useLanguage();

  return (
    <SafeAreaView edges={["top"]} style={styles.flex}>
      <Page>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <Wordmark />
          <LanguageButton />
          <Button
            label={tr("Anmelden")}
            press={() => navigation.navigate("Zugang", { register: false })}
          />
        </View>
        {process.env.EXPO_PUBLIC_FITTRACK_USB === "1" && (
          <Hint>
            {tr(
              "USB-Test · PC mit laufendem FitTrack-Backend und USB-Weiterleitung erforderlich. Nur ein Testkonto verwenden.",
            )}
          </Hint>
        )}
        <View
          style={{
            width: "100%",
            maxWidth: 420,
            alignSelf: "center",
            aspectRatio: 687 / 523,
          }}
        >
          <Image
            testID="welcome-team"
            source={require("../../frontend/src/welcome/team.png")}
            accessibilityLabel={teamAlt}
            resizeMode="contain"
            style={{ width: "100%", height: "100%", borderRadius: 22 }}
          />
        </View>
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            { fontSize: 34, letterSpacing: -1.3, fontWeight: "900" },
          ]}
        >
          {tr("Dein Training.")}
          {"\n"}
          <Text style={{ color: palette.brand }}>{tr("Dein Tempo.")}</Text>
        </Text>
        <T>{tr(intro)}</T>
        <Button
          primary
          label={tr("Konto erstellen")}
          press={() => navigation.navigate("Zugang", { register: true })}
        />
        {features.map(([title, description], i) => (
          <View
            key={tr(title)}
            style={{
              borderTopWidth: 1,
              borderColor: palette.border,
              paddingTop: 16,
              gap: 5,
            }}
          >
            <Row>
              <Text style={{ color: palette.accent, fontWeight: "800" }}>
                0{i + 1}
              </Text>
              <Text accessibilityRole="header" style={styles.title}>
                {tr(title)}
              </Text>
            </Row>
            <Hint>{tr(description)}</Hint>
          </View>
        ))}
      </Page>
    </SafeAreaView>
  );
}
