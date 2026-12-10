import { describe, expect, it } from "vitest";
import { isIconName, searchIcons } from "./icon-search";

const names = ["house", "house-plus", "lighthouse", "hammer", "hash", "lightbulb"];

describe("searchIcons", () => {
	it("puts names that start with the query first, then ones that contain it", () => {
		expect(searchIcons(names, "hou")).toEqual(["house", "house-plus", "lighthouse"]);
	});

	it("matches words separated by spaces or dashes, ignoring case", () => {
		expect(searchIcons(names, "House Plus")).toEqual(["house-plus"]);
	});

	it("lists the first ones when there's no query, up to the limit", () => {
		expect(searchIcons(names, "  ", 2)).toEqual(["house", "house-plus"]);
	});
});

describe("isIconName", () => {
	it("accepts Lucide-style names only", () => {
		expect(isIconName("git-pull-request")).toBe(true);
		expect(isIconName("x")).toBe(true);
		expect(isIconName("<svg>")).toBe(false);
		expect(isIconName("Has Space")).toBe(false);
		expect(isIconName("")).toBe(false);
	});
});
