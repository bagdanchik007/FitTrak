module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (
    ["preview", "production"].includes(profile) &&
    (!url || !url.startsWith("https://"))
  )
    throw Error("EXPO_PUBLIC_API_URL mit HTTPS für diesen Build setzen.");
  return {
    ...config,
    name: "FitTrack",
    slug: "fittrack-mobile",
    orientation: "default",
    userInterfaceStyle: "dark",
    backgroundColor: "#090f19",
    ios: {
      supportsTablet: true,
      bundleIdentifier: "de.fittrak.fittrack",
      infoPlist: {
        NSLocalNetworkUsageDescription:
          "FitTrack verbindet sich im WLAN mit deinem lokalen Server.",
      },
    },
    android: {
      package: "de.fittrak.fittrack",
      adaptiveIcon: {
        foregroundImage: "./assets/foreground.png",
        backgroundColor: "#090f19",
      },
    },
    plugins: [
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
