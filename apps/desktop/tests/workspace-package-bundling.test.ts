import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const configPath = resolve(__dirname, "../electron.vite.config.ts");

describe("desktop workspace package bundling", () => {
  it("bundles the TypeScript API workspace package into the Electron main process", () => {
    const config = readFileSync(configPath, "utf8");

    expect(config).toContain('exclude: ["@pickup/api"]');
  });

});
