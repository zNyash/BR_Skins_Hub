import { describe, expect, it } from "vitest";
import { chipValue, finishToken, replaceToken, setChip } from "./edit";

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

describe("chipValue", () => {
	const values = ["no-skins", "no-links"];
	it("reads a single token", () => {
		expect(chipValue("x is:no-skins", "is", values)).toBe("no-skins");
	});

	it("ignores negated tokens, ! included", () => {
		expect(chipValue("!is:no-skins", "is", values)).toBeNull();
		expect(chipValue("-is:no-skins", "is", values)).toBeNull();
	});
	it("is null (All) when there's no token of the key", () => {
		expect(chipValue("x", "is", values)).toBeNull();
		expect(chipValue("-is:no-skins", "is", values)).toBeNull();
	});
	it("is empty (no chip) for several, unknown or non-`:` tokens", () => {
		expect(chipValue("is:no-skins is:no-links", "is", values)).toBe("");
		expect(chipValue("is:other", "is", values)).toBe("");
		expect(chipValue("is:>no-skins", "is", values)).toBe("");
	});
	it("ignores negated tokens, like setChip does", () => {
		expect(chipValue("is:no-skins -is:no-links", "is", values)).toBe("no-skins");
		expect(setChip("is:no-skins -is:no-links", "is", null)).toBe("-is:no-links");
	});
});

describe("setChip", () => {
	it("replaces all tokens of the key with one", () => {
		expect(setChip("x is:a is:b", "is", "c")).toBe("x is:c");
	});
	it("removes tokens when null", () => {
		expect(setChip("x is:a is:b", "is", null)).toBe("x");
		expect(setChip("is:a x", "is", null)).toBe("x");
	});
	it("appends when absent", () => {
		expect(setChip("x", "is", "c")).toBe("x is:c");
		expect(setChip("", "is", "c")).toBe("is:c");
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
