import { describe, expect, it } from "vitest";
import { finishToken, hasToken, replaceToken, toggleToken } from "./edit";

describe("replaceToken", () => {
	it("replaces the token at the caret", () => {
		expect(replaceToken("whitecat upd foo", 12, "updated:")).toEqual({
			text: "whitecat updated: foo",
			caret: 17
		});
	});

	it("inserts a new token after a trailing space", () => {
		expect(replaceToken("foo ", 4, "updated:")).toEqual({ text: "foo updated:", caret: 12 });
	});

	it("places the caret inside the insert when asked", () => {
		expect(replaceToken("down", 4, "downloads:over()", 15)).toEqual({
			text: "downloads:over()",
			caret: 15
		});
	});
});

describe("hasToken", () => {
	it("finds the exact token, either negation sign", () => {
		expect(hasToken("foo !has:setup", "!has:setup")).toBe(true);
		expect(hasToken("-has:setup", "!has:setup")).toBe(true);
		expect(hasToken("HAS:Setup", "has:setup")).toBe(true);
		expect(hasToken("synced:before(30d)", "synced:before(30d)")).toBe(true);
	});
	it("tells negated and plain apart", () => {
		expect(hasToken("has:setup", "!has:setup")).toBe(false);
		expect(hasToken("!has:setup", "has:setup")).toBe(false);
		expect(hasToken("has:setup:mouse", "has:setup")).toBe(false);
	});
});

describe("toggleToken", () => {
	it("adds to an empty or filled query", () => {
		expect(toggleToken("", "has:setup")).toBe("has:setup");
		expect(toggleToken("cosu ", "has:setup")).toBe("cosu has:setup");
	});
	it("removes a present token and its space", () => {
		expect(toggleToken("a has:setup b", "has:setup")).toBe("a b");
		expect(toggleToken("-has:image", "!has:image")).toBe("");
	});
	it("replaces the exclusive ones, whatever their case", () => {
		expect(toggleToken("HAS:SETUP x", "!has:setup", ["has:setup"])).toBe("x !has:setup");
		expect(toggleToken("type:mouse", "type:tablet", ["type:mouse", "type:keyboard"])).toBe(
			"type:tablet"
		);
	});
	it("leaves other tokens alone", () => {
		expect(toggleToken("!has:skins has:setup", "!has:skins")).toBe("has:setup");
	});
});

describe("finishToken", () => {
	it("closes an open parenthesis and adds the space", () => {
		expect(finishToken("downloads:over(10", 0, 17)).toEqual({
			text: "downloads:over(10) ",
			caret: 19
		});
	});

	it("only adds the space when the token is complete", () => {
		expect(finishToken("tag:anime", 0, 9)).toEqual({ text: "tag:anime ", caret: 10 });
	});

	it("steps over a space that's already there", () => {
		expect(finishToken("downloads:over(10 beta", 0, 17)).toEqual({
			text: "downloads:over(10) beta",
			caret: 19
		});
	});

	it("leaves a quoted value's parentheses alone", () => {
		expect(finishToken('tag:"a (b"', 0, 10).text).toBe('tag:"a (b" ');
	});
});
