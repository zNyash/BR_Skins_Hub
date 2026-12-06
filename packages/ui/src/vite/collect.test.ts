import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectIconNames } from "./index";

describe("collectIconNames", () => {
	it("reads every given dir and skips tests", () => {
		const root = mkdtempSync(join(tmpdir(), "icons-"));
		const app = join(root, "app");
		const lib = join(root, "lib", "nested");
		mkdirSync(app);
		mkdirSync(lib, { recursive: true });
		writeFileSync(join(app, "x.svelte"), `<Icon name="house" />`);
		writeFileSync(join(lib, "y.ts"), `const icon = "lucide:star";`);
		writeFileSync(join(lib, "z.test.ts"), `const icon = "lucide:trash";`);

		const names = collectIconNames([app, join(root, "lib")]);

		expect(names).toContain("house");
		expect(names).toContain("lucide:star");
		expect(names).not.toContain("lucide:trash");
	});
});
