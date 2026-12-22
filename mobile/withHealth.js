const {
  withMainActivity,
  withAndroidManifest,
} = require("expo/config-plugins");
module.exports = (config) => {
  withMainActivity(config, (c) => {
    const main = c.modResults;
    const marker =
      "dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate.setPermissionDelegate(this)";
    if (!main.contents.includes(marker)) {
      main.contents = main.contents.replace(
        /super\.onCreate\([^)]*\)/,
        (line) => line + "\n    " + marker,
      );
      if (!main.contents.includes(marker))
        throw Error("Health Connect activity missing");
    }
    return c;
  });
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0];
    const aliases = (app["activity-alias"] ??= []);
    if (
      !aliases.some(
        (x) => x.$["android:name"] === "ViewPermissionUsageActivity",
      )
    )
      aliases.push({
        $: {
          "android:name": "ViewPermissionUsageActivity",
          "android:targetActivity": ".MainActivity",
          "android:exported": "true",
          "android:permission":
            "android.permission.START_VIEW_PERMISSION_USAGE",
        },
        "intent-filter": [
          {
            action: [
              {
                $: {
                  "android:name": "android.intent.action.VIEW_PERMISSION_USAGE",
                },
              },
            ],
            category: [
              {
                $: {
                  "android:name": "android.intent.category.HEALTH_PERMISSIONS",
                },
              },
            ],
          },
        ],
      });
    return c;
  });
};
