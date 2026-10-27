import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const nativeDir = dirname(dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
let tokenCssPath;
try {
  tokenCssPath = require.resolve("@thevent/ds/tokens.css");
} catch {
  tokenCssPath = join(nativeDir, "..", "desktop", "node_modules", "@thevent", "ds", "src", "tokens.css");
}
const source = await readFile(tokenCssPath, "utf8");
const rootBlock = source.match(/:root\s*\{([\s\S]*?)\}/)?.[1];
const lightBlock = source.match(/\[data-theme="light"\]\s*\{([\s\S]*?)\}/)?.[1];
if (!lightBlock) throw new Error("@thevent/ds light token block not found");

const parse = (block) => Object.fromEntries(
  [...(block ?? "").matchAll(/--qz-([\w-]+):\s*([^;]+);/g)].map(([, key, value]) => [key, value.trim()]),
);
const values = { ...parse(rootBlock), ...parse(lightBlock) };
for (const key of [
  "color-neutral-void",
  "color-neutral-bone",
  "color-brand-primary",
  "color-brand-accent",
  "color-feedback-success",
  "color-feedback-info",
]) {
  if (!values[key]) throw new Error(`Missing official token: ${key}`);
}

const target = join(nativeDir, "theme", "official-light-tokens.css");
const css = `/* Generated from @thevent/ds/tokens.css. Do not edit manually. */\n:root {\n${Object.entries(values)
  .map(([key, value]) => `  --thevent-${key}: ${value};`)
  .join("\n")}\n}\n`;
await writeFile(target, css, "utf8");
console.log(`Generated ${target}`);
