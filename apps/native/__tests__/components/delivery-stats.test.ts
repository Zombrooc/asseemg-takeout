import { readFileSync } from "node:fs";
import path from "node:path";

const componentPath = path.resolve(__dirname, "../../components/mobile/event/delivery-stats.tsx");
const screenPath = path.resolve(__dirname, "../../app/(drawer)/events/[eventId].tsx");

describe("delivery stats component", () => {
  it("keeps the attached visual contract without dynamic clipping", () => {
    const source = readFileSync(componentPath, "utf8");

    expect(source).toContain('testID="delivery-stats"');
    expect(source).toContain('label: "Participantes"');
    expect(source).toContain('label: "Entregas sincronizadas"');
    expect(source).toContain('label: "Demais situações"');
    expect(source).not.toContain("overflow-hidden");
    expect(source).not.toContain('overflow: "hidden"');
  });

  it("maps list counts to the stats shown in the participant screen", () => {
    const source = readFileSync(screenPath, "utf8");

    expect(source).toContain("<DeliveryStats");
    expect(source).toContain("synchronized={confirmed}");
    expect(source).toContain("other={pending}");
  });
});
