import { describe, expect, it } from "vitest";
import { MAX_DEPTH, parseBio, parseTree, treeText, type BioNode } from "./tree";

type Tag = Extract<BioNode, { kind: "tag" }>;
const tag = (node: BioNode | undefined): Tag => {
	if (node?.kind !== "tag") throw new Error(`not a tag: ${JSON.stringify(node)}`);
	return node;
};
const text = (node: BioNode | undefined) => {
	if (node?.kind !== "text") throw new Error(`not text: ${JSON.stringify(node)}`);
	return node.text;
};

describe("parseTree: reading tags", () => {
	it("reads [tag=value] and named settings", () => {
		const [box, notice] = parseTree(
			"[box=My title]x[/box][notice type=info color=200 icon=star]y[/notice]"
		);
		expect(tag(box)).toMatchObject({ name: "box", value: "My title", attrs: {} });
		expect(tag(notice)).toMatchObject({
			name: "notice",
			value: null,
			attrs: { type: "info", color: "200", icon: "star" }
		});
	});

	it("reads quoted named settings", () => {
		const [notice] = parseTree('[notice type=info title="My setup"]x[/notice]');
		expect(tag(notice).attrs).toEqual({ type: "info", title: "My setup" });
	});

	it("keeps balanced brackets inside a value", () => {
		const [box] = parseTree("[box=[size=150][b]Setup[/b][/size]]x[/box]");
		expect(tag(box).value).toBe("[size=150][b]Setup[/b][/size]");
		expect(text(tag(box).children[0])).toBe("x");
	});

	it("reads a box title that spans lines, like osu!", () => {
		const input = "[box=collabs][box=Pokémon\n    Osu! Br Collab]x[/box][/box]";
		const inner = tag(tag(parseTree(input)[0]).children[0]);
		expect(inner).toMatchObject({ name: "box", value: "Pokémon\n    Osu! Br Collab" });
		expect(text(inner.children[0])).toBe("x");
		expect(treeText(parseTree(input))).toBe(input);
	});

	it("keeps every other tag's value on one line", () => {
		const input = "[url=https://a.b\n]x[/url]";
		expect(parseTree(input)).toEqual([{ kind: "text", text: input }]);
	});

	it("keeps a url with brackets in it", () => {
		const [url] = parseTree("[url=https://a.b/?x=[1]]t[/url]");
		expect(tag(url).value).toBe("https://a.b/?x=[1]");
	});

	it("reads tag names case-insensitively", () => {
		const [b] = parseTree("[B]x[/b]");
		expect(tag(b).name).toBe("b");
	});

	it("only takes [br] in lowercase, so [BR] stays text", () => {
		expect(parseTree("[BR] player")).toEqual([{ kind: "text", text: "[BR] player" }]);
		expect(tag(parseTree("a[br]b")[1]).name).toBe("br");
	});

	it("keeps code, c and imagemap content as raw text", () => {
		const [code] = parseTree("[code][b]not bold[/b][/code]");
		expect(tag(code).children).toEqual([{ kind: "text", text: "[b]not bold[/b]" }]);
	});

	it("treats *, br and icon as void tags", () => {
		const nodes = parseTree("[list][*]a[*]b[/list] [icon=heart] x");
		const list = tag(nodes[0]);
		expect(list.children.map((n) => (n.kind === "tag" ? `<${n.name}>` : n.text))).toEqual([
			"<*>",
			"a",
			"<*>",
			"b"
		]);
		expect(tag(nodes[2])).toMatchObject({ name: "icon", value: "heart", raw: { close: null } });
	});

	it("drops [/*] inside a list", () => {
		const list = tag(parseTree("[list][*]a[/*][*]b[/*][/list]")[0]);
		expect(
			list.children.filter((n) => n.kind === "text").map((n) => n.kind === "text" && n.text)
		).toEqual(["a", "b"]);
	});
});

describe("parseTree: broken input shows as typed", () => {
	it("keeps plain brackets as text", () => {
		const input = "[BR] player rank [#123] a]b[c [] [ x ]";
		expect(treeText(parseTree(input))).toBe(input);
		expect(parseTree(input).every((n) => n.kind === "text")).toBe(true);
	});

	it("turns an unclosed tag into text and keeps what follows", () => {
		const nodes = parseTree("x[notice]open y");
		expect(nodes.every((n) => n.kind === "text")).toBe(true);
		expect(treeText(nodes)).toBe("x[notice]open y");
	});

	it("turns a stray closing tag into text", () => {
		expect(parseTree("y[/box]")).toEqual([{ kind: "text", text: "y[/box]" }]);
	});

	it("ends crossed tags where their parent ends, like osu!, and drops their late closing tag", () => {
		const input = "[notice][centre]a[/notice]b[/centre]";
		const [notice, after] = parseBio(input);
		expect(tag(tag(notice).children[0])).toMatchObject({
			name: "centre",
			children: [{ kind: "text", text: "a" }]
		});
		expect(after).toEqual({ kind: "text", text: "b" });
		expect(treeText(parseTree(input))).toBe(input);
	});

	it("shows a crossed tag that never closes as typed", () => {
		const [b] = parseBio("[b][i]x[/b]");
		expect(tag(b).children).toEqual([{ kind: "text", text: "[i]x" }]);
	});

	it("ends a box that never closes where its parent ends, like osu!", () => {
		const input = "[notice][box=collabs][box=one]a[/box][spoilerbox]b[/notice]after";
		const [notice, after] = parseBio(input);
		const collabs = tag(tag(notice).children[0]);
		expect(collabs).toMatchObject({ name: "box", value: "collabs" });
		expect(collabs.children.map((n) => tag(n).name)).toEqual(["box", "spoilerbox"]);
		expect(after).toEqual({ kind: "text", text: "after" });
		expect(treeText(parseTree(input))).toBe(input);
	});

	it("still shows a later stray [/box] after a box that closed late", () => {
		const nodes = parseBio("[b][box=a]x[/b]y[/box]z[/box]");
		expect(nodes.at(-1)).toEqual({ kind: "text", text: "yz[/box]" });
	});

	it("takes an empty value, as osu! does for [box=]", () => {
		expect(tag(parseTree("[box=]x[/box]")[0])).toMatchObject({ name: "box", value: "" });
	});

	it("shows tags nested past MAX_DEPTH as typed", () => {
		const input = "[b]".repeat(MAX_DEPTH + 1) + "x" + "[/b]".repeat(MAX_DEPTH + 1);
		let node = parseTree(input)[0];
		for (let d = 1; d < MAX_DEPTH; d++) node = tag(node).children[0];
		expect(tag(node).children[0]).toEqual({ kind: "text", text: "[b]x" });
		expect(treeText(parseTree(input))).toBe(input);
	});

	it("prints every input back exactly", () => {
		for (const input of [
			"[b][i]x[/b][/i]",
			"[notice type=info]a[box=[b]t[/b]]b[/box][/notice]",
			"[list=1]T[*]a\n[*]b[/list]",
			"[code]\n  [b]x\n[/code]",
			"[[[]]] [/] [=] [b=] [notice type=]",
			'[quote="Ana B"]x[/quote]'
		]) {
			expect(treeText(parseTree(input))).toBe(input);
		}
	});
});

describe("parseBio: whitespace around block tags", () => {
	it("renders the spec's example as specified", () => {
		const input = [
			"[notice type=info]",
			"    All of this should be rendered like the one below",
			"[/notice]",
			"",
			"",
			"",
			"[heading]",
			"    Having all those spaces before the next tag should not",
			"    affect the amount of line breaks but these ones should.",
			"[/heading]"
		].join("\n");
		const nodes = parseBio(input);
		expect(nodes).toHaveLength(2);
		expect(tag(nodes[0]).children).toEqual([
			{ kind: "text", text: "All of this should be rendered like the one below" }
		]);
		expect(tag(nodes[1]).children).toEqual([
			{
				kind: "text",
				text: "Having all those spaces before the next tag should not\naffect the amount of line breaks but these ones should."
			}
		]);
	});

	it("drops line breaks between text and a block", () => {
		const nodes = parseBio("text\n\n\n[heading]h[/heading]\nMore");
		expect(text(nodes[0])).toBe("text");
		expect(text(nodes[2])).toBe("More");
	});

	it("keeps line breaks in text with no blocks around", () => {
		expect(parseBio("a\nb")).toEqual([{ kind: "text", text: "a\nb" }]);
	});

	it("keeps indentation inside code, trimming only its edge line breaks", () => {
		const [code] = parseBio("[code]\n  x\n    y\n[/code]");
		expect(tag(code).children).toEqual([{ kind: "text", text: "  x\n    y" }]);
	});

	it("treats Windows line endings like \\n", () => {
		const input = "[notice]\n  a\n[/notice]\n\nb\nc";
		expect(parseBio(input.replaceAll("\n", "\r\n"))).toEqual(parseBio(input));
	});

	it("leaves spaces next to inline tags alone", () => {
		expect(treeText(parseBio("a [b]bold[/b] word"))).toBe("a [b]bold[/b] word");
	});
});

describe("parseBio: worst-case input stays fast", () => {
	const fast = (input: string) => {
		const t0 = performance.now();
		const nodes = parseBio(input);
		expect(performance.now() - t0).toBeLessThan(200);
		return nodes;
	};

	it("2000 nested notices around 40k of text", () => {
		fast("[notice]".repeat(2000) + "x".repeat(40000) + "[/notice]".repeat(2000));
	});

	it("60k of values that never close", () => {
		const input = "[b][i][box=[[[".repeat(4300);
		expect(treeText(parseTree(input))).toBe(input);
		fast(input);
	});

	it("thousands of closing tags that match nothing", () => {
		fast("[b]".repeat(10000) + "[/i]".repeat(10000));
	});

	it("thousands of nested tags never closed", () => {
		fast("[notice]x".repeat(6000));
	});
});

describe("review fixes", () => {
	const fast = (input: string) => {
		const t0 = performance.now();
		const nodes = parseBio(input);
		expect(performance.now() - t0).toBeLessThan(200);
		expect(treeText(parseTree(input))).toBe(input);
		return nodes;
	};

	it("stays fast on named settings that never close", () => {
		fast("[a x=".repeat(12000));
	});

	it("stays fast on raw tags that never close", () => {
		fast("[imagemap]".repeat(6000));
		fast("[c]".repeat(20000));
	});

	it("stays fast on values that never close", () => {
		fast("[a=".repeat(20000));
	});

	it("keeps the whitespace around a block tag that shows as typed", () => {
		expect(treeText(parseBio("text\n[heading=5]x[/heading]\nmore"))).toBe(
			"text\n[heading=5]x[/heading]\nmore"
		);
		expect(treeText(parseBio("a [*] b"))).toBe("a [*] b");
		expect(treeText(parseBio("x [title]y[/title] z"))).toBe("x [title]y[/title] z");
		expect(treeText(parseBio("see\n[box]no title[/box]\nend"))).toBe(
			"see\n[box]no title[/box]\nend"
		);
	});
});
