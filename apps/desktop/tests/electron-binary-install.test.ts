import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const packagePath = resolve(__dirname, "../package.json");

describe("Electron binary setup", () => {
	it("installs the Electron binary before starting dev or preview", () => {
		const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as {
			scripts: Record<string, string>;
		};

		expect(packageJson.scripts.dev).toBe("install-electron --no && electron-vite dev");
		expect(packageJson.scripts.preview).toBe("install-electron --no && electron-vite preview");
	});
});
