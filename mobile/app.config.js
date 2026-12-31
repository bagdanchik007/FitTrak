const fs = require("node:fs");
const path = require("node:path");

function validateFirebase(file, projectId) {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(projectId))
    throw Error("Firebase benötigt eine gültige EAS-Projekt-ID.");
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.resolve(__dirname, file), "utf8"));
  } catch {
    throw Error("google-services.json fehlt oder ist nicht lesbar.");
  }
  if (data?.private_key || data?.type === "service_account")
    throw Error("Keinen Dienstkontoschlüssel in die App einbinden.");
  const android =
    Array.isArray(data?.client) &&
    data.client.find(
      (entry) =>
        entry?.client_info?.android_client_info?.package_name ===
        "de.fittrak.fittrack",
    );
  const sender = data?.project_info?.project_number;
  if (
    !/^\d+$/.test(sender) ||
    !data.project_info.project_id ||
    !android?.client_info?.mobilesdk_app_id?.startsWith(
      `1:${sender}:android:`,
    ) ||
    !android.api_key?.some((key) => key?.current_key)
  )
    throw Error(
      "Firebase-Android-Konfiguration für de.fittrak.fittrack prüfen.",
    );
}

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
  if (firebase) validateFirebase(firebase, projectId);
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (
    ["preview", "production"].includes(profile) &&
    (!url || !url.startsWith("https://"))
  )
    throw Error("EXPO_PUBLIC_API_URL mit HTTPS für diesen Build setzen.");
  return {
    ...config,
    name: usb ? "FitTrack USB" : "FitTrack",
    slug: "fittrack",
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
      versionCode: 40005,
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
