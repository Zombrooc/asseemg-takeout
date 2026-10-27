import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const nativeRoot = path.resolve(__dirname, "../..");
const sourceRoots = ["app", "components", "contexts", "lib"].map((entry) =>
  path.join(nativeRoot, entry),
);
const styledNativePrimitives = new Set([
  "ActivityIndicator",
  "FlatList",
  "Modal",
  "Pressable",
  "ScrollView",
  "Text",
  "TextInput",
  "View",
]);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(absolute);
    return entry.isFile() && /\.(ts|tsx)$/.test(entry.name) ? [absolute] : [];
  });
}

function classNameTags(source: string): Set<string> {
  return new Set(
    [...source.matchAll(/<([A-Z][A-Za-z0-9_.]*)\b[^>]*\bclassName=/gs)].map(
      (match) => match[1].split(".")[0],
    ),
  );
}

describe("native UI runtime boundary", () => {
  it("uses the canonical Uniwind primitive for every className-bearing native tag", () => {
    const violations: string[] = [];

    for (const file of sourceRoots.flatMap(sourceFiles)) {
      const source = readFileSync(file, "utf8");
      const styledTags = classNameTags(source);
      if (styledTags.size === 0) continue;

      const nativeImports = source.matchAll(
        /import\s*\{([^}]*)\}\s*from\s*["']react-native["'];/gs,
      );
      for (const declaration of nativeImports) {
        for (const specifier of declaration[1].split(",")) {
          const cleaned = specifier.trim().replace(/^type\s+/, "");
          const [imported, local = imported] = cleaned.split(/\s+as\s+/);
          if (styledNativePrimitives.has(imported) && styledTags.has(local)) {
            violations.push(`${path.relative(nativeRoot, file)} imports ${local} from react-native`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("does not wrap official Uniwind primitives or restore a global Metro shim", () => {
    const primitives = readFileSync(path.join(nativeRoot, "lib/primitives.ts"), "utf8");
    const metro = readFileSync(path.join(nativeRoot, "metro.config.js"), "utf8");

    expect(primitives).not.toContain("withUniwind(");
    expect(primitives.match(/uniwind\/components\//g)).toHaveLength(8);
    expect(metro).not.toContain("react-native-shim");
    expect(metro).not.toContain("resolver.resolveRequest");
  });

  it("keeps participant-backed virtualized rows visible while snapshots hydrate", () => {
    const offenders = sourceRoots
      .flatMap(sourceFiles)
      .filter((file) => {
        const source = readFileSync(file, "utf8");
        return source.includes("useParticipantEntity(") && /if\s*\(!snapshot\)\s*return\s+null/.test(source);
      })
      .map((file) => path.relative(nativeRoot, file));

    expect(offenders).toEqual([]);
  });
});
