import { describe, expect, it } from "vitest";
import { tokenize } from "./language";

describe("bbcode tokens", () => {
	it("marks brackets, names, values and settings", () => {
		expect(tokenize("[notice type=info]hi[/notice]")).toEqual([
			["bracket", "["],
			["tagName", "notice"],
			[null, " "],
			["attributeName", "type"],
			["operator", "="],
			["attributeValue", "info"],
			["bracket", "]"],
			[null, "hi"],
			["bracket", "[/"],
			["tagName", "notice"],
			["bracket", "]"]
		]);
	});

	it("marks a tag's own value", () => {
		expect(tokenize("[size=150]")).toEqual([
			["bracket", "["],
			["tagName", "size"],
			["operator", "="],
			["attributeValue", "150"],
			["bracket", "]"]
		]);
	});

	it("keeps text inside [code] plain", () => {
		expect(tokenize("[code][b]x[/code]").map(([t, s]) => (t ? s : null))).toEqual([
			"[",
			"code",
			"]",
			null,
			"[/",
			"code",
			"]"
		]);
	});

	it("treats [BR] as text and [br] as a tag", () => {
		expect(tokenize("[BR]")).toEqual([[null, "[BR]"]]);
		expect(tokenize("[br]")[1]).toEqual(["tagName", "br"]);
	});

	it("leaves a lone [ and unknown words as text", () => {
		expect(tokenize("a [ b")).toEqual([[null, "a [ b"]]);
		expect(tokenize("[nope]")).toEqual([[null, "[nope]"]]);
	});

	it("follows a tag across lines", () => {
		expect(tokenize("[code]\n[b]\n[/code]").filter(([t]) => t === "tagName")).toEqual([
			["tagName", "code"],
			["tagName", "code"]
		]);
	});
});
