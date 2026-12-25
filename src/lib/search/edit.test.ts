import { describe, expect, it } from "vitest";
import { finishToken, hasToken, replaceToken, setKeyToken, toggleToken } from "./edit";

describe("replaceToken", () => {
	it("replaces the token at the caret", () => {
		expect(replaceToken("whitecat upd foo", 12, "updated:")).toEqual({
			text: "whitecat updated: foo",
			caret: 17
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
});

describe("toggleToken", () => {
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
});

describe("finishToken", () => {
	it("closes an open parenthesis and adds the space", () => {
		expect(finishToken("downloads:over(10", 0, 17)).toEqual({
			text: "downloads:over(10) ",
			caret: 19
		});
	});

	it("leaves a quoted value's parentheses alone", () => {
		expect(finishToken('tag:"a (b"', 0, 10).text).toBe('tag:"a (b" ');
	});
});

describe("setKeyToken", () => {
	it("replaces the key's pairs and keeps the rest of the query", () => {
		expect(setKeyToken("ny sort:name has:setup", "sort", "sort:views")).toBe(
			"ny has:setup sort:views"
		);
		expect(setKeyToken("", "sort", "sort:skins-asc")).toBe("sort:skins-asc");
	});

	it("removes them for null", () => {
		expect(setKeyToken("sort:views ny", "sort", null)).toBe("ny");
	});
});
