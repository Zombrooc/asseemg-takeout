import { readFileSync } from "node:fs";
import path from "node:path";

import { semanticLightTokens } from "../../theme/tokens";

const NATIVE_ROOT = path.resolve(__dirname, "../..");
const GLOBAL_CSS = path.join(NATIVE_ROOT, "global.css");
const APP_JSON = path.join(NATIVE_ROOT, "app.json");
const TSCONFIG = path.join(NATIVE_ROOT, "tsconfig.json");

function lightVariantValues(css: string) {
  const variant = /@variant light\s*\{([\s\S]*?)\n\s*\}/.exec(css)?.[1];
  if (!variant) throw new Error("The light Uniwind variant is missing.");
  return Object.fromEntries(
    [...variant.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, key, value]) => [key, value.trim()]),
  );
}

describe("style-system contract", () => {
  it("keeps TypeScript verification non-emitting", () => {
    const config = JSON.parse(readFileSync(TSCONFIG, "utf8")) as { compilerOptions?: { noEmit?: boolean } };
    expect(config.compilerOptions?.noEmit).toBe(true);
  });

  it("uses the same light semantic colours for Uniwind and native StyleSheet consumers", () => {
    const variables = lightVariantValues(readFileSync(GLOBAL_CSS, "utf8"));
    expect(variables).toMatchObject({
      accent: semanticLightTokens.accent,
      "accent-foreground": semanticLightTokens.accentForeground,
      background: semanticLightTokens.background,
      foreground: semanticLightTokens.foreground,
      success: semanticLightTokens.success,
      warning: semanticLightTokens.warning,
      danger: semanticLightTokens.danger,
      muted: semanticLightTokens.muted,
      "muted-foreground": semanticLightTokens.mutedForeground,
      border: semanticLightTokens.border,
      card: semanticLightTokens.card,
    });
  });

  it("declares a single light-only theme policy for native startup", () => {
    const app = JSON.parse(readFileSync(APP_JSON, "utf8")) as { expo?: { userInterfaceStyle?: string } };
    expect(app.expo?.userInterfaceStyle).toBe("light");
    expect(readFileSync(path.join(NATIVE_ROOT, "app/_layout.tsx"), "utf8")).toContain('Uniwind.setTheme("light")');
  });
});
