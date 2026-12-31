module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const usb = process.env.EXPO_PUBLIC_FITTRACK_USB === "1";
  if (
    usb &&
    (profile ||
      process.env.EAS_BUILD ||
      process.env.EXPO_PUBLIC_API_URL ||
      process.env.GOOGLE_SERVICES_JSON)
  )
    throw Error(
      "USB-Test nur lokal ohne EAS, Firebase und externe API-Adresse bauen.",
    );
  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const firebase = process.env.GOOGLE_SERVICES_JSON;
  if (firebase && !projectId)
    throw Error("Firebase benötigt eine EAS-Projekt-ID.");
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (
    ["preview", "production"].includes(profile) &&
    (!url || !url.startsWith("https://"))
  )
    throw Error("EXPO_PUBLIC_API_URL mit HTTPS für diesen Build setzen.");
  return {
    ...config,
    name: usb ? "FitTrack USB" : "FitTrack",
    slug: "fittrack-mobile",
    extra: {
      ...config.extra,
      ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}),
      pushConfigured: Boolean(!usb && firebase && projectId),
    },
    orientation: "default",
    userInterfaceStyle: "dark",
    backgroundColor: "#0a0a0a",
    platforms: ["android", "web"],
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
      versionCode: 40004,
      package: usb ? "de.fittrak.fittrack.usb" : "de.fittrak.fittrack",
      allowBackup: false,
      blockedPermissions:
        usb || ["preview", "production"].includes(profile)
          ? ["android.permission.SYSTEM_ALERT_WINDOW"]
          : [],
      adaptiveIcon: {
        foregroundImage: "./assets/foreground.png",
        backgroundColor: "#0a0a0a",
      },
    },
    plugins: [
      [
        "expo-build-properties",
        {
          android: {
            minSdkVersion: 26,
            // Room reflects on this generated constructor before React Native starts.
            extraProguardRules:
              "-keep class androidx.work.impl.WorkDatabase_Impl { *; }",
          },
        },
      ],
      "expo-notifications",
      "expo-background-task",
      "react-native-health-connect",
      "./withHealth",
      "./withWindowsCmake",
      "./withAcademy",
      ...(usb ? ["./withUsb"] : []),
      ["expo-image-picker", { microphonePermission: false }],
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
          backgroundColor: "#0a0a0a",
          image: "./assets/foreground.png",
          imageWidth: 164,
        },
      ],
    ],
  };
};
