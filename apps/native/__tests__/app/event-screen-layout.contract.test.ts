import { readFileSync } from "node:fs";
import path from "node:path";

const nativeRoot = path.resolve(__dirname, "../..");

function source(relativePath: string) {
  return readFileSync(path.join(nativeRoot, relativePath), "utf8");
}

describe("event participant screen layout contract", () => {
  it("keeps reference spacing local to the participant event screen", () => {
    const screen = source("app/(drawer)/events/[eventId].tsx");

    expect(screen).toContain("style={eventStyles.stats}");
    expect(screen).toContain("stats: { marginTop: 21 }");
    expect(screen).toContain("searchArea: { marginTop: 22 }");
    expect(screen).toContain("gap: 9");
    expect(screen).toContain("horizontal");
    expect(screen).toContain("minHeight: 39");
    expect(screen).toContain("marginTop: 15");
    expect(screen).toContain("marginTop: 22, marginBottom: 13");
  });

  it("retains the reference control and card geometry without clipping", () => {
    const search = source("components/mobile/event/search-bar.tsx");
    const scanner = source("components/mobile/event/quick-actions-row.tsx");
    const row = source("components/mobile/participant-list-item.tsx");

    expect(search).toContain("height: 52, minHeight: 52, borderRadius: 11");
    expect(scanner).toContain("width: 53, height: 52, minHeight: 52");
    expect(row).toContain("borderRadius: 12");
    expect(row).toContain("minHeight: 40");
    expect(row).toContain("paddingVertical: 9");
    expect(row).not.toContain('overflow: "hidden"');
  });

  it("keeps participant search accessible and provides a return-to-top control", () => {
    const screen = source("app/(drawer)/events/[eventId].tsx");

    expect(screen).toContain("stickySearchArea: { paddingBottom: 12");
    expect(screen).toContain('testID="participant-scroll-to-top"');
    expect(screen).toContain("scrollToOffset({ offset: 0, animated: true })");
    expect(screen).toContain("contentOffset.y > 180");
  });
});
