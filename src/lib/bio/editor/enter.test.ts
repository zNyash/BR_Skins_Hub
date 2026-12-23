import { describe, expect, it } from "vitest";
import { splitBetweenTags } from "./enter";

describe("splitBetweenTags", () => {
	it("opens an indented line between a tag and its close", () => {
		expect(splitBetweenTags("[box=x]", "[/box]", "")).toEqual({ insert: "\n    \n", cursor: 5 });
	});

	it("keeps the outer indent", () => {
		expect(splitBetweenTags("  [notice type=info]", "[/notice]", "  ")).toEqual({
			insert: "\n      \n  ",
			cursor: 7
		});
	});

	it("matches names regardless of case", () => {
		expect(splitBetweenTags("[CENTRE]", "[/centre]", "")).not.toBeNull();
	});

	it("ignores mismatched or missing tags", () => {
		expect(splitBetweenTags("[b]", "[/i]", "")).toBeNull();
		expect(splitBetweenTags("text", "", "")).toBeNull();
		expect(splitBetweenTags("[b] x", "[/b]", "")).toBeNull();
	});
});
