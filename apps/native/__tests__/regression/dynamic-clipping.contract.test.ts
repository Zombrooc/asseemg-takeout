import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const nativeRoot = path.resolve(__dirname, "../..");
const sourceRoots = [path.join(nativeRoot, "app"), path.join(nativeRoot, "components")];

function sourceFiles(): Array<{ relativePath: string; source: string }> {
  const files: Array<{ relativePath: string; source: string }> = [];
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(filePath);
      else if (/\.tsx?$/.test(entry.name)) {
        files.push({
          relativePath: path.relative(nativeRoot, filePath).replaceAll("\\", "/"),
          source: readFileSync(filePath, "utf8"),
        });
      }
    }
  };
  sourceRoots.forEach(visit);
  return files;
}

describe("dynamic container clipping contract", () => {
  it("limits overflow clipping to audited fixed-size masks", () => {
    const occurrences = sourceFiles().flatMap(({ relativePath, source }) => {
      const count = source.match(/overflow\s*:\s*["']hidden["']|\boverflow-hidden\b/g)?.length ?? 0;
      return Array.from({ length: count }, () => relativePath);
    });

    expect(occurrences.sort()).toEqual([
      "app/pair.tsx",
      "app/pair.tsx",
      "components/mobile/home/event-card.tsx",
    ]);
  });

  it("keeps participant cards free of clipping and conditional border geometry", () => {
    const participantCard = readFileSync(
      path.join(nativeRoot, "components/mobile/participant-list-item.tsx"),
      "utf8",
    );

    expect(participantCard).not.toMatch(/overflow\s*:\s*["']hidden["']|\boverflow-hidden\b/);
    expect(participantCard).not.toContain("borderLeftWidth");
    expect(participantCard).not.toContain("zIndex");
    expect(participantCard).not.toContain("elevation");
  });
});
