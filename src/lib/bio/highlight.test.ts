import { describe, expect, it } from "vitest";
import { codeLanguage, highlightCode } from "./highlight";

describe("codeLanguage", () => {
	it("names a known extension", () => {
		expect(codeLanguage("ts")).toEqual({ name: "TypeScript", ext: "ts", known: true });
	});

	it("reads the extension case-insensitively", () => {
		expect(codeLanguage("PY")?.name).toBe("Python");
	});

	it("shows an unknown extension as typed", () => {
		expect(codeLanguage("zig")).toEqual({ name: "zig", ext: "zig", known: false });
	});

	it("rejects anything but a short extension", () => {
		expect(codeLanguage('ts" onclick="x')).toBeNull();
		expect(codeLanguage("a".repeat(21))).toBeNull();
		expect(codeLanguage("")).toBeNull();
	});
});

describe("highlightCode", () => {
	it("marks up a known language with hljs classes", () => {
		expect(highlightCode("const a = 1;", "ts")).toContain(
			'<span class="hljs-keyword">const</span>'
		);
	});

	it("escapes the code", () => {
		const html = highlightCode('const s = "<script>";', "ts");
		expect(html).not.toContain("<script>");
		expect(html).toContain("&lt;script&gt;");
	});

	it("leaves an unknown language unhighlighted", () => {
		expect(highlightCode("a < b", "zig")).toBeNull();
	});

	it("highlights skin.ini files", () => {
		expect(highlightCode("[General]\nName: whitecat", "ini")).toContain("hljs-section");
	});
});
