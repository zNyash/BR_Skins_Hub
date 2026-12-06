import { describe, expect, it } from "vitest";
import type { IconifyJSON } from "@iconify/types";
import { findIconNames, pickIcons } from "./bundle";

const lucide: IconifyJSON = {
	prefix: "lucide",
	width: 24,
	height: 24,
	icons: { download: { body: "<path d='D'/>" }, wide: { body: "<path d='W'/>", width: 32 } },
	aliases: { "arrow-down": { parent: "download" }, loop: { parent: "loop" } }
};
const simple: IconifyJSON = { prefix: "simple-icons", icons: { x: { body: "<path d='X'/>" } } };

describe("findIconNames", () => {
	it("finds names in attributes, ternaries and maps, with or without a set prefix", () => {
		const source = `<Icon name="download" /> {copied ? 'check' : "copy"} { twitter: "simple-icons:x" }`;
		expect(findIconNames(source)).toEqual(new Set(["download", "check", "copy", "simple-icons:x"]));
	});

	it("skips strings that can't be icon names", () => {
		expect(findIconNames(`"Hello there" "a/b" "UPPER" "trailing-"`).size).toBe(0);
	});
});

describe("pickIcons", () => {
	it("keys bare names under the default set and keeps each icon's size", () => {
		expect(pickIcons(["download", "wide"], [lucide])).toEqual({
			"lucide:download": { body: "<path d='D'/>", width: 24, height: 24 },
			"lucide:wide": { body: "<path d='W'/>", width: 32, height: 24 }
		});
	});

	it("resolves aliases and other sets, and drops everything else", () => {
		const picked = pickIcons(
			["arrow-down", "simple-icons:x", "not-an-icon", "nope:x", "loop"],
			[lucide, simple]
		);
		expect(Object.keys(picked)).toEqual(["lucide:arrow-down", "simple-icons:x"]);
		expect(picked["lucide:arrow-down"].body).toBe("<path d='D'/>");
		expect(picked["simple-icons:x"].width).toBe(16);
	});
});
