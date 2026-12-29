const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...config.watchFolders,
  path.resolve(__dirname, "../frontend/src/api"),
  path.resolve(__dirname, "../frontend/src/welcome"),
  path.resolve(__dirname, "../frontend/public/exercises"),
];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
module.exports = config;
