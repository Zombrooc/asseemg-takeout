import { readFileSync } from "node:fs";
import path from "node:path";

const modalPath = path.resolve(
	__dirname,
		"../../components/mobile/event/edit-participant-modal.tsx",
);

describe("edit-participant-modal background regression", () => {
	it("keeps the dialog opaque and above the dimmed modal surface", () => {
		const source = readFileSync(modalPath, "utf8");

		expect(source).toContain('backgroundColor: "rgba(0,0,0,0.4)"');
		expect(source).toContain('backgroundColor: "#ffffff"');
		expect(source).toContain("zIndex: 1");
	});
});
