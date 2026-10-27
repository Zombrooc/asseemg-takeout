import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const primitivesPath = path.resolve(__dirname, "../../lib/primitives.ts");
const buttonPath = path.resolve(__dirname, "../../components/ui/button.tsx");
const badgePath = path.resolve(__dirname, "../../components/ui/badge.tsx");

describe("button pressable integration", () => {
  it("uses Uniwind's native Pressable once so function styles reach React Native", () => {
    const source = readFileSync(primitivesPath, "utf8");

    expect(source).toContain('require("uniwind/components/Pressable")');
    expect(source).toContain("export const Pressable");
    expect(source).not.toContain("withUniwind(");
    expect(source).not.toContain("withUniwind(RNPressable");
  });

  it("keeps callback styles on the native Pressable boundary", () => {
    const button = readFileSync(buttonPath, "utf8");
    const badge = readFileSync(badgePath, "utf8");

    expect(button).toContain('import { Pressable, StyleSheet } from "react-native"');
    expect(button).toContain("style={({ pressed }");
    expect(button).not.toContain("className={className}");
    expect(badge).toContain('from "@/lib/primitives"');
  });

  it("keeps bordered buttons visually distinct from filled secondary buttons", () => {
    const button = readFileSync(buttonPath, "utf8");

    expect(button).toContain('bordered: { backgroundColor: "transparent"');
    expect(button).toContain('variant === "bordered" ? styles.bordered');
    expect(button).toContain('variant === "bordered" ? styles.textBordered');
  });

  it("keeps application Pressables on the canonical primitive", () => {
    const sourceRoots = [
      path.resolve(__dirname, "../../app"),
      path.resolve(__dirname, "../../components"),
    ];
    const sources: Array<{ filePath: string; source: string }> = [];
    const visit = (directory: string) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const filePath = path.join(directory, entry.name);
        if (entry.isDirectory()) visit(filePath);
        else if (/\.(ts|tsx)$/.test(entry.name)) sources.push({ filePath, source: readFileSync(filePath, "utf8") });
      }
    };
    sourceRoots.forEach(visit);

    const nativePressableImports = sources.flatMap(({ filePath, source }) =>
      (source.match(/import(?:\s+type)?\s*\{[^}]*\}\s*from\s*["']react-native["'];/g) ?? [])
        .filter((declaration) => /\bPressable\s*[,}]|\bPressable\s+as\b/.test(declaration))
        .map(() => path.relative(path.resolve(__dirname, "../.."), filePath).replaceAll("\\", "/")),
    );
    expect(nativePressableImports).toEqual(["components/ui/button.tsx"]);
  });

  it("keeps the Metro resolver free of a global react-native shim", () => {
    const metro = readFileSync(path.resolve(__dirname, "../../metro.config.js"), "utf8");

    expect(metro).not.toContain("react-native-shim");
    expect(metro).not.toContain("resolver.resolveRequest");
  });
});
