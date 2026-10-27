import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const NATIVE_ROOT = path.resolve(__dirname, "../..");

function routeSources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return routeSources(entryPath);
    return entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")
      ? [readFileSync(entryPath, "utf-8")]
      : [];
  });
}

function sourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(entryPath) : [entryPath];
  });
}

describe("canonical mobile UI imports", () => {
  it("keeps Expo routes on components/mobile rather than parallel legacy trees", () => {
    for (const source of routeSources(path.join(NATIVE_ROOT, "app"))) {
      expect(source).not.toContain("@/components/mobile-native/");
      expect(source).not.toContain("@/components/mobile-tamagui/");
      expect(source).not.toContain("@/components/ui-tamagui/");
    }
  });

  it("keeps only the canonical operational UI tree", () => {
    expect(sourceFiles(path.join(NATIVE_ROOT, "components/mobile-native"))).toEqual([]);
    expect(sourceFiles(path.join(NATIVE_ROOT, "components/mobile-tamagui"))).toEqual([]);
    expect(sourceFiles(path.join(NATIVE_ROOT, "components/ui-tamagui"))).toEqual([]);
    expect(sourceFiles(path.join(NATIVE_ROOT, "app/(drawer)/(tabs)"))).toEqual([]);
    expect(existsSync(path.join(NATIVE_ROOT, "app/modal.tsx"))).toBe(false);
  });
});
