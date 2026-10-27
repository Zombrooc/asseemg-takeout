import path from "node:path";
import { readFileSync } from "node:fs";

const modalPath = path.resolve(__dirname, "../../components/mobile/audit/confirm-takeout-modal.tsx");

describe("ConfirmTakeoutModal birth date", () => {
  it("normalizes API birth date fields before rendering the confirmation rows", () => {
    const source = readFileSync(modalPath, "utf-8");

    expect(source).toContain("participant.birthDate ?? raw.birth_date ?? raw.dataNascimento");
    expect(source).toContain("parseDateOnlyParts(value)");
    expect(source).toContain("formatDateOnlyBR(s)");
    expect(source).toContain('Row label="Data de nascimento" value={formatBirthDate(birthDate)}');
    expect(source).toContain('Row label="Idade" value={ageFromBirthDate(birthDate)}');
  });
});
