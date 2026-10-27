import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const canonicalItemPath = path.resolve(
  __dirname,
  "../../components/mobile/participant-list-item.tsx"
);
const interpolationStart = "$" + "{";

function loadSource(filePath: string): string {
  expect(existsSync(filePath)).toBe(true);
  return readFileSync(filePath, "utf-8");
}

describe("participant list item alerts", () => {
  it("keeps alert prop and inline message rendering in the canonical row", () => {
    const source = loadSource(canonicalItemPath);

    expect(source).toContain("alerts?: ParticipantAlert[];");
    expect(source).toContain(`testID={\`participant-alert-icon-${interpolationStart}id}\`}`);
    expect(source).toContain("{alert.message}");
  });

  it("keeps the confirmed participant action available for viewing", () => {
    const source = loadSource(canonicalItemPath);

    expect(source).toContain("accessibilityLabel={state.primaryActionLabel}");
    expect(source).toContain("onPress={() => onPrimaryAction(entityKey)}");
  });

  it("keeps the rendered row legible without relying on the active theme", () => {
    const source = loadSource(canonicalItemPath);

    expect(source).not.toContain("<Card");
    expect(source).toContain('semanticLightTokens as token');
    expect(source).toContain("backgroundColor: token.surface");
    expect(source).toContain('borderWidth: 1');
    expect(source).toContain("color: token.textPrimary");
    expect(source).toContain("color: token.textTertiary");
  });

  it("keeps the reference card hierarchy for kit details", () => {
    const source = loadSource(canonicalItemPath);

    expect(source).toContain("bibNumber?: number | null;");
    expect(source).toContain("shirtSize?: string | null;");
    expect(source).toContain(`Peito #${interpolationStart}bibNumber}`);
    expect(source).toContain("Camiseta");
    expect(source).toContain("styles.kitDetails");
    expect(source).toContain('state.statusLabel ?? "Aguardando"');
  });

  it("does not leave virtualized rows visually empty while an entity hydrates", () => {
    const screenPath = path.resolve(
      __dirname,
      "../../app/(drawer)/events/[eventId].tsx",
    );
    const screenSource = loadSource(screenPath);
    const source = loadSource(canonicalItemPath);

    expect(source).toContain("ParticipantListItemPlaceholder");
    expect(screenSource).toMatch(
      /if \(!snapshot\) \{[\s\S]*?return <ParticipantListItemPlaceholder \/>;[\s\S]*?\}/,
    );
    expect(screenSource).not.toContain("if (!snapshot) return null;");
    expect(source).toContain('testID="participant-list-item-placeholder"');
    expect(source).toContain("Carregando participante");

    const historySource = loadSource(
      path.resolve(__dirname, "../../components/mobile/audit/history-participant-item.tsx"),
    );
    expect(historySource).not.toContain("if (!snapshot) return null;");
    expect(historySource).toContain('testID="history-participant-placeholder"');
  });
});
