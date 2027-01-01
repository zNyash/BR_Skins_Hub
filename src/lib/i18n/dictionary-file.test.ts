import { describe, expect, it } from "vitest";
import { AREAS, areaOf, en, pt } from "./dict";
import { readLines, replaceLine } from "./dictionary-file";

const sources = import.meta.glob<string>("./dict/{en,pt}/*.ts", {
	query: "?raw",
	import: "default",
	eager: true
});
const files = Object.entries(sources);

describe("readLines", () => {
	it("reads every line of every dictionary file", () => {
		const read = (l: string) =>
			Object.fromEntries(
				files.filter(([path]) => path.includes(`/${l}/`)).flatMap(([, s]) => [...readLines(s)])
			);
		expect(read("en")).toEqual(
			Object.fromEntries(Object.entries(en).map(([key, { text }]) => [key, text]))
		);
		expect(read("pt")).toEqual(pt);
	});
});

describe("areaOf", () => {
	it("names the file each line is in", () => {
		for (const area of AREAS) {
			const keys = [...readLines(sources[`./dict/en/${area}.ts`]).keys()];
			expect(keys.filter((key) => areaOf(key) !== area)).toEqual([]);
		}
		expect(areaOf("gone.key")).toBeUndefined();
	});
});

describe("replaceLine", () => {
	it.each(files)("leaves %s identical when every line gets its own text", (_path, source) => {
		let result = source;
		for (const [key, text] of readLines(source)) result = replaceLine(result, key, text)!;
		expect(result).toBe(source);
	});

	const ptSource = sources["./dict/pt/public.ts"];
	const enSource = sources["./dict/en/public.ts"];
	const key = "public.nav.players";

	it.each(['Say "oi"', `"a" and 'b'`, "it's", "back\\slash", "two\nlines\tand a tab", "$& $1 `x`"])(
		"keeps %j as it is",
		(text) => {
			for (const source of [ptSource, enSource]) {
				const lines = readLines(replaceLine(source, key, text)!);
				expect(lines.get(key)).toBe(text);
				expect(lines.size).toBe(readLines(source).size);
			}
		}
	);

	it("breaks after the key past 100 columns, and joins again when it fits", () => {
		const long = "x".repeat(90);
		const broken = replaceLine(ptSource, key, long)!;
		expect(broken).toContain(`\t"${key}":\n\t\t"${long}",\n`);
		expect(replaceLine(broken, key, "Players")).toContain(`\t"${key}": "Players",\n`);
	});

	it("is null for a line the file doesn't have", () => {
		expect(replaceLine(ptSource, "gone.key", "x")).toBeNull();
	});
});
