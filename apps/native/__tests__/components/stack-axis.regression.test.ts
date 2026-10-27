import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const nativeRoot = path.resolve(__dirname, "../..");
const sourceRoots = [path.join(nativeRoot, "app"), path.join(nativeRoot, "components")];

function collectTsxFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return collectTsxFiles(entryPath);
    }

    return entry.isFile() && entry.name.endsWith(".tsx") ? [entryPath] : [];
  });
}

function openingTags(source: string, components: string): string[] {
  return source.match(new RegExp(`<(?:${components})\\b[^>]*>`, "g")) ?? [];
}

describe("stack axis regression", () => {
  it("does not try to override stack axes through className", () => {
    const violations: string[] = [];

    for (const file of sourceRoots.flatMap(collectTsxFiles)) {
      const source = readFileSync(file, "utf8");

      for (const tag of openingTags(source, "Card|YStack")) {
        if (/className[\s\S]*\bflex-row\b/.test(tag)) {
          violations.push(`${path.relative(nativeRoot, file)}: ${tag}`);
        }
      }

      for (const tag of openingTags(source, "XStack")) {
        if (/className[\s\S]*\bflex-col\b/.test(tag)) {
          violations.push(`${path.relative(nativeRoot, file)}: ${tag}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("makes the connection card horizontal through the Stack API", () => {
    const source = readFileSync(
      path.join(nativeRoot, "components/mobile/home/connection-status-card.tsx"),
      "utf8",
    );
    const [cardTag] = openingTags(source, "Card");

    expect(cardTag).toContain('flexDirection="row"');
    expect(cardTag).not.toContain("flex-row");
  });
});
