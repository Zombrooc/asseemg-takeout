import { readFileSync } from "node:fs";
import path from "node:path";

const modalPath = path.resolve(
	__dirname,
	"../../components/mobile/event/edit-participant-modal.tsx",
);

describe("edit-participant-modal date picker", () => {
	it("uses the native calendar while preserving the API date-only format", () => {
		const source = readFileSync(modalPath, "utf8");

		expect(source).toContain("@react-native-community/datetimepicker");
		expect(source).toContain('mode="date"');
		expect(source).toContain('display={Platform.OS === "android" ? "calendar" : "compact"}');
		expect(source).toContain("onValueChange={handleDateValueChange}");
		expect(source).toContain("onDismiss={handleDateDismiss}");
		expect(source).not.toContain("onChange={");
		expect(source).toContain('{birthDate ? formatDateInput(birthDate) : "DD/MM/AAAA"}');
		expect(source).toContain("formatPickerDate");
		expect(source).toContain('birthDate: normalizeDateOnly(birthDate.trim()) ?? birthDate.trim()');
	});
});
