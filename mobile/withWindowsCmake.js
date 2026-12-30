const { withAppBuildGradle } = require("expo/config-plugins");

// Ninja can hit the Windows path limit inside generated React Native targets.
// Hash long object paths and bound native parallelism on small build machines.
function configureWindowsCmake(contents) {
  if (contents.includes("-DCMAKE_OBJECT_PATH_MAX=")) return contents;
  const marker = "    defaultConfig {";
  if (contents.split(marker).length !== 2)
    throw Error("Android defaultConfig fehlt oder ist nicht eindeutig.");
  return contents.replace(
    marker,
    `${marker}
        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=250", "-DCMAKE_JOB_POOLS=ftcompile=2", "-DCMAKE_JOB_POOL_COMPILE=ftcompile"
            }
        }`,
  );
}

module.exports = (config) =>
  process.platform !== "win32"
    ? config
    : withAppBuildGradle(config, (c) => {
        c.modResults.contents = configureWindowsCmake(c.modResults.contents);
        return c;
      });

module.exports.configureWindowsCmake = configureWindowsCmake;
