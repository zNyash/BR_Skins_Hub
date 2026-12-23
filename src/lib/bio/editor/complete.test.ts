import { describe, expect, it } from "vitest";
import { completeAt, tagSnippet } from "./complete";

const labels = (r: ReturnType<typeof completeAt>) => r?.options.map((o) => o.label) ?? [];

describe("completeAt", () => {
	it("lists tag names after [, each with a summary", () => {
		const r = completeAt("hi [no", []);
		expect(r?.from).toBe(4);
		expect(labels(r)).toContain("notice");
		expect(r?.options.every((o) => o.detail && o.info)).toBe(true);
	});

	it("lists the open tags, innermost first, after [/", () => {
		const r = completeAt("[box=x][b]a[/", []);
		expect(r?.from).toBe(13);
		expect(labels(r)).toEqual(["b", "box"]);
	});

	it("leaves closed and void tags out of [/", () => {
		expect(labels(completeAt("[i]x[/i][icon=heart][br][u]y[/", []))).toEqual(["u"]);
	});

	it("lists setting names not used yet, then their values", () => {
		expect(labels(completeAt("[notice ", []))).toEqual(["type", "color", "icon"]);
		expect(labels(completeAt("[notice type=info ", []))).toEqual(["color", "icon"]);
		const r = completeAt("[notice type=w", []);
		expect(r?.from).toBe(13);
		expect(r?.options).toContainEqual({ label: "warning" });
	});

	it("lists a tag's own values", () => {
		expect(labels(completeAt("[heading=", []))).toEqual(["2", "3"]);
		expect(labels(completeAt("[code lang=", []))).toContain("ini");
	});

	it("lists icons with their icon for [icon=, osu! icons included", () => {
		const r = completeAt("[icon=he", ["heart", "star"]);
		expect(r?.from).toBe(6);
		expect(r?.options).toContainEqual({ label: "heart", icon: "heart" });
		expect(labels(r)).toContain("mode-osu");
		expect(labels(r)).toContain("flag-br");
	});

	it("stays quiet inside raw tags and in plain text", () => {
		expect(completeAt("[code]\n[b", [])).toBeNull();
		expect(completeAt("[code lang=ts]x[/code] [c]a[", [])).toBeNull();
		expect(completeAt("plain words", [])).toBeNull();
		expect(completeAt("[b]done[/b] more", [])).toBeNull();
	});

	it("wakes up again after a raw tag closes", () => {
		expect(labels(completeAt("[code]x[/code]\n[no", []))).toContain("notice");
	});

	it("offers br only in lowercase", () => {
		expect(labels(completeAt("[B", []))).not.toContain("BR");
		expect(labels(completeAt("[b", []))).toContain("br");
	});
});

describe("tagSnippet", () => {
	it("puts inline tags on one line, cursor inside", () => {
		expect(tagSnippet("b")).toEqual({ text: "[b][/b]", cursor: 3 });
	});

	it("puts block tags on their own lines, indented", () => {
		expect(tagSnippet("notice")).toEqual({ text: "[notice]\n    \n[/notice]", cursor: 13 });
	});

	it("leaves the value open for tags that need one", () => {
		expect(tagSnippet("icon")).toEqual({ text: "[icon=]", cursor: 6 });
		expect(tagSnippet("url")).toEqual({ text: "[url=][/url]", cursor: 5 });
	});

	it("writes void tags whole", () => {
		expect(tagSnippet("br")).toEqual({ text: "[br]", cursor: 4 });
	});
});
