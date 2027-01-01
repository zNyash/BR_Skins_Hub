import { describe, expect, it } from "vitest";
import { osuPageToBio } from "./import";

describe("osuPageToBio", () => {
	it("leaves text without blocks alone", () => {
		expect(osuPageToBio("line one\nline two\n\nthree")).toBe("line one\nline two\n\nthree");
	});

	it("leaves blocks with nothing between them alone", () => {
		expect(osuPageToBio("[centre]a[/centre][centre]b[/centre]")).toBe(
			"[centre]a[/centre][centre]b[/centre]"
		);
	});

	it("turns the empty lines osu! shows between blocks into [br]", () => {
		// osu! drops the first newline after a closing block tag.
		expect(osuPageToBio("[centre]a[/centre]\n[centre]b[/centre]")).toBe(
			"[centre]a[/centre]\n[centre]b[/centre]"
		);
		expect(osuPageToBio("[/notice]\n\n[notice]")).toBe("[/notice]\n[br]\n[notice]");
		expect(osuPageToBio("[centre]a[/centre]\n\n\n[centre]b[/centre]")).toBe(
			"[centre]a[/centre]\n[br][br]\n[centre]b[/centre]"
		);
	});

	it("does the same between text and a block", () => {
		expect(osuPageToBio("hi\n[heading]x[/heading]")).toBe("hi\n[heading]x[/heading]");
		expect(osuPageToBio("hi\n\n\n[heading]x[/heading]")).toBe(
			"hi[br][br][br]\n[heading]x[/heading]"
		);
		expect(osuPageToBio("[b]hi[/b]\n\n[heading]x[/heading]")).toBe(
			"[b]hi[/b][br][br]\n[heading]x[/heading]"
		);
	});

	it("and between a block and text", () => {
		expect(osuPageToBio("[heading]a[/heading]\nmore")).toBe("[heading]a[/heading]\nmore");
		expect(osuPageToBio("[heading]a[/heading]\n\nmore")).toBe("[heading]a[/heading]\n[br]more");
	});

	it("leaves the edges of a block's content alone", () => {
		expect(osuPageToBio("[centre]\n\na\n\n[/centre]")).toBe("[centre]\n\na\n\n[/centre]");
		expect(osuPageToBio("[box=x]\n[centre]a[/centre]\n[/box]")).toBe(
			"[box=x]\n[centre]a[/centre]\n[/box]"
		);
	});

	it("leaves code untouched", () => {
		const code = "[code]\n[centre]a[/centre]\n\n[centre]b[/centre]\n[/code]";
		expect(osuPageToBio(code)).toBe(code);
	});

	it("reads Windows line endings", () => {
		expect(osuPageToBio("[/notice]\r\n\r\n[notice]")).toBe("[/notice]\n[br]\n[notice]");
	});

	it("leaves the start and end of the page alone", () => {
		expect(osuPageToBio("\n\n[centre]a[/centre]\n\n")).toBe("\n\n[centre]a[/centre]\n\n");
	});

	it("counts a tag with a bracket in its value, and spaces before the newline", () => {
		expect(osuPageToBio("[box=a[b]\n\n[centre]x[/centre]")).toBe("[box=a[b]\n\n[centre]x[/centre]");
		expect(osuPageToBio("[/notice] \t\n \n[notice]")).toBe("[/notice]\n[br]\n[notice]");
	});

	it.each([
		["spaces", " "],
		["unclosed code tags", "[code]"],
		["half-written code tags", "[code="],
		["lines", "[centre]a[/centre]\n\n"],
		["open brackets and lines", "[a\n"]
	])("reads a full page of %s quickly", (_name, piece) => {
		const page = piece.repeat(Math.ceil(60_000 / piece.length));
		const start = performance.now();
		osuPageToBio(page);
		expect(performance.now() - start).toBeLessThan(200);
	});
});
