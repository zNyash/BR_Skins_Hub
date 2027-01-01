import { describe, expect, it } from "vitest";
import { formatBio } from "./format";
import { BIO_REFERENCE } from "./reference";
import { renderBio } from "./render";

const render = (s: string) => renderBio(s, { icon: () => undefined });

const SAMPLES = [
	...BIO_REFERENCE.flatMap((g) => g.tags.map((t) => t.example)),
	"[box=a][box=Two\n    lines][b]x[/b]\ny[/box][/box]",
	"[notice][box=never closed][box=b]x[/box]\n[/notice]\nafter",
	"[notice][centre][heading]ABOUT ME[/heading]\n\nI'm 22.\nIt's [b]NOT[/b] me.\n\n\n[url=https://a.b]x [size=70](y)[/size][/url]\n[/centre]\n[/notice]\n\n[notice]\n[heading]PLAYSTYLE[/heading]\n\nTablet\n[box=Old]\nMouse.\nPalm.\n[/box]\n[/notice]",
	"  indented\n\t\ttext [centre]  mid  [/centre]  after\n\n",
	"[list]Title[*]one\n[*] two [b]bold[/b]\n[*]three[/list]",
	"[notice type=info][notice color=200][notice]deep[/notice][/notice][/notice]",
	"[box=[size=150][b]Title[/b][/size]][spoilerbox]a\n\nb[/spoilerbox][/box]",
	"[code lang=ts]\n  const a = 1;\n\n    b();\n[/code]\nafter",
	"[heading=9]not a heading[/heading] and [title]stray[/title]",
	"[b]x[/i]y[/b] [nope]z[/nope] [BR] [br]",
	"[c]  keep   this [/c]\n[imagemap]\nhttps://a.b/i.png\n0 0 50 50 # x\n[/imagemap]",
	'[quote="me"]a\n[quote]b[/quote]\nc[/quote]'
];

describe("formatBio", () => {
	it("never changes how the page renders, and is stable", () => {
		for (const s of SAMPLES) {
			const out = formatBio(s);
			expect(render(out), s).toBe(render(s));
			expect(formatBio(out), s).toBe(out);
		}
	});

	it("formats the samples rather than giving up on them", () => {
		const unchanged = SAMPLES.filter(
			(s) => /\[(notice|centre|box|list)/.test(s) && !s.includes("\n    ") && formatBio(s) === s
		);
		expect(unchanged).toEqual([]);
		expect(formatBio(SAMPLES.at(-10)!)).toContain("\n        [heading]ABOUT ME[/heading]\n");
	});

	it("puts block tags on their own lines with their content indented", () => {
		expect(formatBio("[notice type=info][title]Hi[/title]Text[/notice]")).toBe(
			"[notice type=info]\n    [title]Hi[/title]\n    Text\n[/notice]"
		);
	});

	it("indents each nesting level", () => {
		expect(formatBio("[notice][box=x]a[centre]b[/centre][/box][/notice]")).toBe(
			"[notice]\n    [box=x]\n        a\n        [centre]b[/centre]\n    [/box]\n[/notice]"
		);
	});

	it("keeps a block whose content is one line on one line", () => {
		expect(formatBio("[centre]\n   hello [b]you[/b]\n[/centre]")).toBe(
			"[centre]hello [b]you[/b][/centre]"
		);
	});

	it("leaves one blank line between top-level blocks, none inside", () => {
		expect(formatBio("[centre]a[/centre][centre]b[/centre]")).toBe(
			"[centre]a[/centre]\n\n[centre]b[/centre]"
		);
		expect(formatBio("text\n\n\n\n[heading]x[/heading]\nmore")).toBe(
			"text\n\n[heading]x[/heading]\n\nmore"
		);
	});

	it("puts each list item on its own line", () => {
		expect(formatBio("[list][*]a[*]b[/list]")).toBe("[list]\n    [*]a\n    [*]b\n[/list]");
	});

	it("keeps line breaks inside text, re-indented", () => {
		expect(formatBio("[box=x]a\n      b[/box]")).toBe("[box=x]\n    a\n    b\n[/box]");
	});

	it("leaves code exactly as typed", () => {
		expect(formatBio("[notice][code]\n  x\n\n[/code][/notice]")).toBe(
			"[notice]\n    [code]\n  x\n\n[/code]\n[/notice]"
		);
	});

	it("leaves plain text and inline tags alone", () => {
		expect(formatBio("a [b]b[/b] c\nnext line")).toBe("a [b]b[/b] c\nnext line");
	});
});
