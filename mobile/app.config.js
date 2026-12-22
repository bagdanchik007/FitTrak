module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (
    ["production", "preview"].includes(profile) &&
    process.env.EXPO_PUBLIC_IPHONE_SETUP === "1"
  )
    throw Error(
      "Freie Serverwahl ist nur für den internen iPhone-Test vorgesehen.",
    );
  if (
    ["preview", "production"].includes(profile) &&
    (!url || !url.startsWith("https://"))
  )
    throw Error("EXPO_PUBLIC_API_URL mit HTTPS für diesen Build setzen.");
  return {
    ...config,
    name: "FitTrack",
    slug: "fittrack-mobile",
    extra: process.env.EXPO_PUBLIC_EAS_PROJECT_ID
      ? { eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID } }
      : (config.extra ?? {}),
    orientation: "default",
    userInterfaceStyle: "dark",
    backgroundColor: "#090f19",
    ios: {
      supportsTablet: true,
      bundleIdentifier: "de.fittrak.fittrack",
      infoPlist: {
        NSMotionUsageDescription:
          "FitTrack zählt deine Schritte, wenn du den Bewegungssensor wählst.",
        NSLocalNetworkUsageDescription:
          "FitTrack verbindet sich im WLAN mit deinem lokalen Server.",
      },
    },
    android: {
      ...(process.env.GOOGLE_SERVICES_JSON
        ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON }
        : {}),
      permissions: [
        "android.permission.ACTIVITY_RECOGNITION",
        "android.permission.health.READ_STEPS",
        "android.permission.health.READ_DISTANCE",
        "android.permission.health.READ_ACTIVE_CALORIES_BURNED",
        "android.permission.health.READ_HEALTH_DATA_IN_BACKGROUND",
      ],
      package: "de.fittrak.fittrack",
      adaptiveIcon: {
        foregroundImage: "./assets/foreground.png",
        backgroundColor: "#090f19",
      },
    },
    plugins: [
      ["expo-build-properties", { android: { minSdkVersion: 26 } }],
      "expo-notifications",
      "expo-background-task",
      "react-native-health-connect",
      "./withHealth",
      [
        "@kingstinct/react-native-healthkit",
        {
          NSHealthShareUsageDescription:
            "FitTrack liest Schritte, Gehstrecke und Aktivitätsenergie für dein Aktivitätsprotokoll.",
          NSHealthUpdateUsageDescription: false,
        },
      ],
      "expo-secure-store",
      [
        "expo-camera",
        {
          cameraPermission: "FitTrack liest den Barcode deiner Lebensmittel.",
          recordAudioAndroid: false,
          microphonePermission: false,
        },
      ],
      [
        "expo-splash-screen",
        {
          backgroundColor: "#090f19",
          image: "./assets/foreground.png",
          imageWidth: 164,
        },
      ],
    ],
  };
};
