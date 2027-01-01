// The description's BBCode as a tree. Our own parser: it keeps every character (`treeText` prints the
// tree back to the exact input), so anything that isn't a valid tag can be shown as typed.

export type BioNode =
	| { kind: "text"; text: string }
	/** A closing tag osu! would drop: its tag already ended where a parent did. Kept for `treeText`. */
	| { kind: "skip"; text: string }
	| {
			kind: "tag";
			/** Lowercased. */
			name: string;
			/** What follows `=` in `[tag=value]`, as typed; null without one. */
			value: string | null;
			/** Named settings, `[tag key=value key2="v w"]`; empty when the tag has a value. */
			attrs: Record<string, string>;
			children: BioNode[];
			/** The tags as typed; `close` is null for void tags. */
			raw: { open: string; close: string | null };
	  };

type Tag = Extract<BioNode, { kind: "tag" }>;

// Where each tag starts in the text, for the editor's scroll sync. Kept beside the tree so the nodes
// stay plain data.
const SOURCE = new WeakMap<BioNode, number>();

/** Where the tag's `[` sits in the text it was parsed from (line endings counted as `\n`). */
export function sourceAt(n: BioNode): number | undefined {
	return SOURCE.get(n);
}

function sameSource<T extends BioNode>(from: BioNode, to: T): T {
	const at = SOURCE.get(from);
	if (at !== undefined) SOURCE.set(to, at);
	return to;
}

/** Tags whose surrounding whitespace means nothing: blocks get their spacing from the layout. */
export const BLOCK_TAGS: ReadonlySet<string> = new Set([
	"notice",
	"box",
	"spoilerbox",
	"code",
	"list",
	"*",
	"quote",
	"heading",
	"centre",
	"left",
	"right",
	"imagemap",
	"youtube",
	"audio",
	"title"
]);

/** No closing tag. */
const VOID_TAGS = new Set(["*", "br", "icon"]);
/** Content is raw text up to the closing tag, never parsed. */
export const RAW_TAGS: ReadonlySet<string> = new Set(["code", "c", "imagemap"]);

/** osu! turns each opening tag into a box on its own, so one that never closes ends with its parent. */
const CLOSES_WITH_PARENT = new Set(["box", "spoilerbox"]);

const NAME = /[a-z0-9*]+/iy;
// Unquoted values stop at `[`, so text full of brackets can't send each one rescanning the line.
const NAMED = /[ \t]+([a-z][a-z0-9-]*)=(?:"([^"\n]*)"|([^\s\]"[]+))/iy;
const NAMED_END = /[ \t]*\]/y;
const CLOSE = /\[\/([a-z0-9*]+)\]/iy;
/** Deeper tags show as typed; bounds every recursive walk of the tree, the renderer's included. */
export const MAX_DEPTH = 100;
/** Long enough for links and BBCode box titles; stops an unclosed `[tag=` scanning the whole text. */
const MAX_VALUE = 2048;

type Open = { name: string; value: string | null; attrs: Record<string, string>; end: number };

/** For each `[`, where its balancing `]` sits (-1 if none). One pass, so reading a value never scans
 *  ahead. */
function matchBrackets(s: string): Int32Array {
	const closer = new Int32Array(s.length).fill(-1);
	const open: number[] = [];
	for (let k = 0; k < s.length; k++) {
		const c = s[k];
		if (c === "[") open.push(k);
		else if (c === "]") {
			const at = open.pop();
			if (at !== undefined) closer[at] = k;
		}
	}
	return closer;
}

/** Reads an opening tag at `s[i] === "["`, or null when it isn't one. */
function readOpen(s: string, i: number, closer: Int32Array): Open | null {
	NAME.lastIndex = i + 1;
	const m = NAME.exec(s);
	if (!m) return null;
	// [br] is lowercase only, so a Brazilian "[BR]" in the text stays text.
	if (m[0].toLowerCase() === "br" && m[0] !== "br") return null;
	const name = m[0].toLowerCase();
	let j = i + 1 + m[0].length;

	if (s[j] === "]") return { name, value: null, attrs: {}, end: j + 1 };

	if (s[j] === "=") {
		// The value runs to the bracket that balances the tag's own, so `[box=[b]t[/b]]` keeps its BBCode.
		const k = closer[i];
		if (k < 0 || k - (j + 1) > MAX_VALUE) return null;
		const value = s.slice(j + 1, k);
		// Only a box title can span lines, as on osu!.
		if (name !== "box" && value.includes("\n")) return null;
		return { name, value, attrs: {}, end: k + 1 };
	}

	if (s[j] === " " || s[j] === "\t") {
		const attrs: Record<string, string> = {};
		for (;;) {
			NAMED.lastIndex = j;
			const a = NAMED.exec(s);
			if (!a) break;
			attrs[a[1].toLowerCase()] = a[2] ?? a[3];
			j = NAMED.lastIndex;
		}
		NAMED_END.lastIndex = j;
		if (Object.keys(attrs).length === 0 || !NAMED_END.exec(s)) return null;
		return { name, value: null, attrs, end: NAMED_END.lastIndex };
	}

	return null;
}

function push(list: BioNode[], node: BioNode) {
	const last = list[list.length - 1];
	if (node.kind === "text") {
		if (!node.text) return;
		if (last?.kind === "text") {
			list[list.length - 1] = { kind: "text", text: last.text + node.text };
			return;
		}
	}
	list.push(node);
}

/** A tag that never got closed is text: its opening tag as typed, then its children in place. */
function flatten(into: BioNode[], tag: Tag) {
	push(into, { kind: "text", text: tag.raw.open });
	for (const child of tag.children) push(into, child);
}

function findClose(s: string, name: string, from: number): { start: number; end: number } | null {
	const re = new RegExp(`\\[/${name}\\]`, "ig");
	re.lastIndex = from;
	const m = re.exec(s);
	return m ? { start: m.index, end: m.index + m[0].length } : null;
}

/** The tree as typed, with no whitespace rules applied. */
export function parseTree(s: string): BioNode[] {
	const root: BioNode[] = [];
	// Open tags, innermost last. Iterative, so deep nesting can't overflow the stack.
	const stack: Tag[] = [];
	// How many of each tag are open, so a closing tag that matches nothing skips the search.
	const openCount = new Map<string, number>();
	const children = () => (stack.length ? stack[stack.length - 1].children : root);
	// Where each tag's last closing tag sits: a crossed tag stays a tag only if it closes later.
	const closer = matchBrackets(s);
	const lastClose = new Map<string, number>();
	for (const m of s.matchAll(/\[\/([a-z0-9*]+)\]/gi)) lastClose.set(m[1].toLowerCase(), m.index);
	// Crossed tags ended early, by name, whose late closing tag is still to come.
	const endedEarly = new Map<string, number>();
	const pop = () => {
		const tag = stack.pop()!;
		openCount.set(tag.name, openCount.get(tag.name)! - 1);
		return tag;
	};

	let i = 0;
	while (i < s.length) {
		const at = s.indexOf("[", i);
		if (at === -1) {
			push(children(), { kind: "text", text: s.slice(i) });
			break;
		}
		if (at > i) push(children(), { kind: "text", text: s.slice(i, at) });
		i = at;

		CLOSE.lastIndex = i;
		const close = CLOSE.exec(s);
		if (close) {
			const name = close[1].toLowerCase();
			const end = CLOSE.lastIndex;
			if (name === "*" && openCount.get("list")) {
				i = end; // osu! allows [/*]; items end at the next [*] anyway
				continue;
			}
			let match = -1;
			for (let k = stack.length - 1; k >= 0 && openCount.get(name); k--) {
				if (stack[k].name === name) {
					match = k;
					break;
				}
			}
			if (match === -1) {
				const early = endedEarly.get(name) ?? 0;
				if (early) endedEarly.set(name, early - 1);
				push(
					children(),
					early ? { kind: "skip", text: close[0] } : { kind: "text", text: close[0] }
				);
			} else {
				// Tags crossed by this closing tag end here, as osu! renders them (`[notice][centre]…[/notice]
				// …[/centre]`), when their own closing tag comes later or they don't need one; otherwise
				// they were never valid.
				while (stack.length - 1 > match) {
					const inner = pop();
					const closesLater = (lastClose.get(inner.name) ?? -1) > i;
					if (closesLater) endedEarly.set(inner.name, (endedEarly.get(inner.name) ?? 0) + 1);
					if (closesLater || CLOSES_WITH_PARENT.has(inner.name)) {
						inner.raw.close = "";
						push(children(), inner);
					} else flatten(children(), inner);
				}
				const tag = pop();
				tag.raw.close = close[0];
				push(children(), tag);
			}
			i = end;
			continue;
		}

		const open = readOpen(s, i, closer);
		if (!open) {
			push(children(), { kind: "text", text: "[" });
			i++;
			continue;
		}
		if (stack.length >= MAX_DEPTH && !VOID_TAGS.has(open.name)) {
			push(children(), { kind: "text", text: s.slice(i, open.end) });
			i = open.end;
			continue;
		}
		const tag: Tag = {
			kind: "tag",
			name: open.name,
			value: open.value,
			attrs: open.attrs,
			children: [],
			raw: { open: s.slice(i, open.end), close: null }
		};
		SOURCE.set(tag, i);
		if (VOID_TAGS.has(open.name)) {
			push(children(), tag);
			i = open.end;
		} else if (RAW_TAGS.has(open.name)) {
			// No closing tag anywhere after it: skip the search, which would scan to the end each time.
			const found =
				(lastClose.get(open.name) ?? -1) >= open.end ? findClose(s, open.name, open.end) : null;
			if (!found) {
				push(children(), { kind: "text", text: tag.raw.open });
				i = open.end;
				continue;
			}
			push(tag.children, { kind: "text", text: s.slice(open.end, found.start) });
			tag.raw.close = s.slice(found.start, found.end);
			push(children(), tag);
			i = found.end;
		} else {
			stack.push(tag);
			openCount.set(tag.name, (openCount.get(tag.name) ?? 0) + 1);
			i = open.end;
		}
	}
	while (stack.length) {
		const tag = pop();
		flatten(children(), tag);
	}
	return root;
}

/** The tree printed back as text; `treeText(parseTree(s)) === s`. */
export function treeText(nodes: BioNode[]): string {
	let out = "";
	for (const n of nodes) {
		out += n.kind !== "tag" ? n.text : n.raw.open + treeText(n.children) + (n.raw.close ?? "");
	}
	return out;
}

/** Whether the tag renders as a block. One shown as typed (a bad value, out of place) stays text, so the
 *  whitespace around it stays too. */
export function rendersAsBlock(n: BioNode | undefined, parent: string | null): boolean {
	if (n?.kind !== "tag" || !BLOCK_TAGS.has(n.name)) return false;
	switch (n.name) {
		case "heading":
			return n.value === null || n.value === "2" || n.value === "3";
		case "box":
			return n.value !== null;
		case "*":
			return parent === "list";
		case "title":
			return parent === "notice";
	}
	return true;
}

/** The whitespace rules: nothing around or at the edges of blocks, no indentation. */
function trimWhitespace(nodes: BioNode[], parent: string | null): BioNode[] {
	const kept: BioNode[] = [];
	for (const n of nodes) if (n.kind !== "skip") push(kept, n);
	const mapped = kept.map((n): BioNode => {
		if (n.kind !== "tag") return { kind: "text", text: n.text.replace(/\n[ \t]+/g, "\n") };
		if (n.name === "code") {
			const raw = n.children[0]?.kind === "text" ? n.children[0].text : "";
			const code = raw.replace(/^[ \t]*\n/, "").replace(/\n[ \t]*$/, "");
			return sameSource(n, { ...n, children: code ? [{ kind: "text", text: code }] : [] });
		}
		if (RAW_TAGS.has(n.name)) return n;
		const children = trimWhitespace(n.children, n.name);
		if (rendersAsBlock(n, parent)) {
			const first = children[0];
			if (first?.kind === "text") children[0] = { kind: "text", text: first.text.trimStart() };
			const last = children[children.length - 1];
			if (last?.kind === "text")
				children[children.length - 1] = { kind: "text", text: last.text.trimEnd() };
		}
		return sameSource(n, { ...n, children: children.filter((c) => c.kind !== "text" || c.text) });
	});
	const out: BioNode[] = [];
	mapped.forEach((n, k) => {
		if (n.kind !== "text") return out.push(n);
		let t = n.text;
		if (rendersAsBlock(mapped[k - 1], parent)) t = t.trimStart();
		if (rendersAsBlock(mapped[k + 1], parent)) t = t.trimEnd();
		if (t) out.push({ kind: "text", text: t });
	});
	return out;
}

/** The description as a tree, with Windows line endings read as `\n` and the whitespace rules applied. */
export function parseBio(text: string): BioNode[] {
	return trimWhitespace(parseTree(text.replace(/\r\n?/g, "\n")), null);
}
