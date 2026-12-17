import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Pages outside the dashboard get the dictionary without the dashboard's and the translation
// editor's lines (publicDictionary), so code they load must not use those lines.
const ROOTS = ["src/routes", "src/lib", "packages/ui/src"];
// Only the dashboard loads these, and it gets the full dictionary.
const SKIP = [
	"src/routes/(admin)",
	"src/routes/api",
	"src/lib/server",
	"src/lib/i18n",
	"src/lib/osk"
];

function files(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const path = join(dir, e.name);
		if (SKIP.some((s) => path.startsWith(s))) return [];
		if (e.isDirectory()) return files(path);
		return /\.(svelte|ts)$/.test(e.name) && !e.name.includes(".test.") ? [path] : [];
	});
}

describe("lines public pages use", () => {
	it("never come from the dashboard or translation editor groups", () => {
		const used = ROOTS.flatMap(files);
		const offenders = used.filter((f) =>
			/["'`](dashboard|translations)\.[a-z_]/.test(readFileSync(f, "utf8"))
		);
		expect(used.length).toBeGreaterThan(50);
		expect(offenders).toEqual([]);
	});
});
