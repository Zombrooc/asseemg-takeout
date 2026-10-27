const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");
const { wrapWithReanimatedMetroConfig } = require("react-native-reanimated/metro-config");
const path = require("node:path");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Passo 1: caminho relativo ao cwd para o transformer do Uniwind bater com filePath (monorepo ou apps/native)
const cssEntryRelative =
  path.relative(process.cwd(), path.join(__dirname, "global.css")) || "global.css";

const uniwindConfig = withUniwindConfig(wrapWithReanimatedMetroConfig(config), {
  cssEntryFile: cssEntryRelative,
  dtsFile: path.join(__dirname, "uniwind-types.d.ts"),
});

// Exclude heavy monorepo dirs from watch/scan. Não bloquear dist (react-native e deps usam .../dist/ como entry)
const blockList = [
  /[\\/]apps[\\/]web[\\/]src-tauri[\\/]target[\\/]/,
  /[\\/]\.turbo[\\/]/,
  /[\\/]\.git[\\/]/,
];
uniwindConfig.resolver.blockList = [...(uniwindConfig.resolver.blockList ?? []), ...blockList];

module.exports = uniwindConfig;
