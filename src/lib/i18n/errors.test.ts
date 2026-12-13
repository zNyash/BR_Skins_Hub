import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "./dict";

// Convex can't import the dictionary, so its error keys are plain strings: this checks them.
const root = join(import.meta.dirname, "../../../convex");
const sources = readdirSync(root, { recursive: true, encoding: "utf8" })
	.filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !f.startsWith("_generated"))
	.map((f) => ({ file: f, text: readFileSync(join(root, f), "utf8") }));

describe("Convex error keys", () => {
	it("finds the Convex sources", () => {
		expect(sources.length).toBeGreaterThan(10);
	});

	it("are all in the English dictionary", () => {
		const keys = sources.flatMap(({ file, text }) =>
			[...text.matchAll(/["'`](errors\.[\w.]+)["'`]/g)].map((m) => ({ file, key: m[1] }))
		);
		expect(keys.length).toBeGreaterThan(20);
		expect(keys.filter(({ key }) => !Object.hasOwn(en, key))).toEqual([]);
	});

	it("are what every fail() call passes, never English text", () => {
		const english = sources.flatMap(({ file, text }) =>
			[...text.matchAll(/\bfail\(\s*[^,]+,\s*(["'`])(.*?)\1/gs)]
				.filter((m) => !m[2].startsWith("errors."))
				.map((m) => ({ file, text: m[2] }))
		);
		expect(english).toEqual([]);
	});
});
