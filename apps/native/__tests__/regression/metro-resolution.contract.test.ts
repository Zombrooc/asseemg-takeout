/**
 * Contract tests: invariants that prevent the Metro resolution bug from recurring.
 * See docs/incidents/2025-02-23-metro-blocklist-dist-resolution.md
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(__dirname, "../../../..");
const NATIVE_ROOT = path.resolve(REPO_ROOT, "apps/native");
const METRO_CONFIG_PATH = path.join(NATIVE_ROOT, "metro.config.js");
const NATIVE_PACKAGE_JSON = path.join(NATIVE_ROOT, "package.json");
const PATCH_PATH = path.join(REPO_ROOT, "patches/@expo__metro-runtime@6.1.2.patch");

describe("metro-resolution contract (non-regression)", () => {
  it("contract 1: blockList must not block path containing abort-controller/dist/abort-controller", () => {
    expect(existsSync(METRO_CONFIG_PATH)).toBe(true);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require(METRO_CONFIG_PATH) as { resolver: { blockList: RegExp[] } };
    const blockList = config.resolver?.blockList ?? [];
    const criticalPath = "node_modules/abort-controller/dist/abort-controller";
    for (const re of blockList) {
      expect(re.test(criticalPath)).toBe(false);
    }
  });

  it("contract 2: apps/native package.json must include react-native-is-edge-to-edge", () => {
    expect(existsSync(NATIVE_PACKAGE_JSON)).toBe(true);
    const pkg = JSON.parse(readFileSync(NATIVE_PACKAGE_JSON, "utf-8")) as {
      dependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.["react-native-is-edge-to-edge"]).toBeDefined();
  });

  it("contract 3: obsolete SDK 54 Metro patch must not remain after the SDK upgrade", () => {
    expect(existsSync(PATCH_PATH)).toBe(false);
  });

  it("contract 4: the effective resolver is owned by Uniwind, not a local react-native shim", () => {
    const metroSource = readFileSync(METRO_CONFIG_PATH, "utf8");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require(METRO_CONFIG_PATH) as {
      resolver?: { resolveRequest?: unknown };
    };

    expect(existsSync(path.join(NATIVE_ROOT, "react-native-shim.js"))).toBe(false);
    expect(metroSource).not.toContain("react-native-shim");
    expect(metroSource).toContain("withUniwindConfig");
    // Uniwind installs this resolver internally to support className. The app
    // must not add a second resolver assignment around it.
    expect(metroSource).not.toMatch(/\.resolveRequest\s*=/);
    expect(typeof config.resolver?.resolveRequest).toBe("function");
  });

  it("contract 5: application sources must not have compiled JavaScript duplicates", () => {
    const generatedFiles: string[] = [];
    const sourceFiles = new Set<string>();
    const visit = (directory: string) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const absolutePath = path.join(directory, entry.name);
        if (entry.isDirectory()) visit(absolutePath);
        else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
          sourceFiles.add(absolutePath.replace(/\.tsx?$/, ""));
        } else if (entry.name.endsWith(".js") || entry.name.endsWith(".jsx")) {
          generatedFiles.push(absolutePath);
        }
      }
    };

    for (const directory of ["app", "components", "contexts", "lib", "theme", "utils"]) {
      visit(path.join(NATIVE_ROOT, directory));
    }

    const shadowingDuplicates = generatedFiles.filter((file) =>
      sourceFiles.has(file.replace(/\.jsx?$/, "")),
    );
    expect(shadowingDuplicates).toEqual([]);
    expect(generatedFiles).toEqual([]);
  });

  it("contract 6: the effective resolver can load TypeScript sources without a global extension override", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const config = require(METRO_CONFIG_PATH) as { resolver?: { sourceExts?: string[] } };
    expect(config.resolver?.sourceExts).toEqual(expect.arrayContaining(["ts", "tsx", "js", "jsx"]));
    expect(config.resolver?.sourceExts).not.toEqual(["ts", "tsx", "js", "jsx"]);
  });

  it("contract 7: Uniwind resolves its installation without Metro traversing above the app root", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const metroEntry = require.resolve("uniwind/metro");
    const resolverSource = readFileSync(metroEntry, "utf8");

    expect(resolverSource).toContain('require.resolve("uniwind/package.json")');
    expect(resolverSource).not.toContain('resolver(context, "uniwind/components", platform)');
  });
});
