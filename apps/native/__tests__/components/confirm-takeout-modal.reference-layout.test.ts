import { readFileSync } from "node:fs";
import path from "node:path";

const modalPath = path.resolve(
  __dirname,
  "../../components/mobile/audit/confirm-takeout-modal.tsx",
);

describe("confirm-takeout-modal reference layout", () => {
  it("keeps the light reference hierarchy and responsive modal layout", () => {
    const source = readFileSync(modalPath, "utf8");

    expect(source).toContain("getConfirmTakeoutModalLayout");
    expect(source).toContain("Dados do participante");
    expect(source).toContain('Row label="Data de nascimento" value={formatBirthDate(birthDate)}');
    expect(source).toContain('Row label="Idade" value={ageFromBirthDate(birthDate)}');
    expect(source).toContain('Row label="Equipe" value={team}');
    expect(source).not.toContain("participantDetailsExpanded");
    expect(source).toContain("#fff4f5");
    expect(source).toContain('name={!isProxyTakeout ? "radio-button-on" : "radio-button-off"}');
    expect(source).toContain('name={isProxyTakeout ? "radio-button-on" : "radio-button-off"}');
    expect(source).toContain('width: readOnly ? undefined : 89');
    expect(source).toContain('backgroundColor="#fff5f6"');
    expect(source).toContain('{readOnly ? "Fechar" : "Cancelar"}');
    expect(source).toContain('height: isTablet ? Math.min(740, modalLayout.cardMaxHeight) : "100%"');
  });
});
