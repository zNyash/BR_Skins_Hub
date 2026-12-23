// Tidies a description: block tags on their own lines, their content indented four spaces a level,
// one blank line between top-level blocks. Only whitespace the renderer ignores is touched (around
// and at the edges of blocks, indentation), so the page looks the same; a result that wouldn't is
// thrown away.

import { renderBio } from "./render";
import { parseTree, RAW_TAGS, rendersAsBlock, treeText, type BioNode } from "./tree";

const INDENT = "    ";
type Tag = Extract<BioNode, { kind: "tag" }>;

function writer() {
	let out = "";
	let atLineStart = true;
	let depth = 0;
	const w = {
		get out() {
			return out;
		},
		set depth(d: number) {
			depth = d;
		},
		/** Starts a new line, unless already at the start of one. */
		newline() {
			if (!atLineStart) {
				out += "\n";
				atLineStart = true;
			}
		},
		/** One empty line before what comes next (none at the very start). */
		blank() {
			w.newline();
			if (out && !out.endsWith("\n\n")) out += "\n";
		},
		write(s: string) {
			if (!s) return;
			if (atLineStart) out += INDENT.repeat(depth);
			out += s;
			atLineStart = false;
		},
		/** Text whose line breaks show: each line starts at the current indent. */
		text(s: string) {
			s.split("\n").forEach((line, i) => {
				if (i > 0) {
					out += "\n";
					atLineStart = true;
				}
				// Indentation after a line break never shows; the caller trims what else can go.
				w.write(i > 0 ? line.trimStart() : line);
			});
		},
		/** As typed, no indent added inside. */
		verbatim(s: string) {
			if (!s) return;
			out += s;
			atLineStart = s.endsWith("\n");
		}
	};
	return w;
}
type Writer = ReturnType<typeof writer>;

const hasBlock = (nodes: BioNode[], parent: string): boolean =>
	nodes.some(
		(n) => n.kind === "tag" && (rendersAsBlock(n, parent) || hasBlock(n.children, n.name))
	);

function emitNodes(
	w: Writer,
	nodes: BioNode[],
	parent: string | null,
	depth: number,
	edges: boolean
) {
	const top = parent === null;
	nodes.forEach((n, k) => {
		const prevBlock = rendersAsBlock(nodes[k - 1], parent);
		const nextBlock = rendersAsBlock(nodes[k + 1], parent);
		w.depth = depth;
		if (n.kind !== "tag") {
			let t = n.text;
			if (prevBlock || (edges && k === 0)) t = t.trimStart();
			if (nextBlock || (edges && k === nodes.length - 1)) t = t.trimEnd();
			if (!t) return;
			// `[*]` keeps its text on its own line.
			if (prevBlock && !(nodes[k - 1].kind === "tag" && (nodes[k - 1] as Tag).name === "*")) {
				if (top) w.blank();
				else w.newline();
			}
			w.text(t);
			return;
		}
		if (rendersAsBlock(n, parent)) {
			if (top && k > 0) w.blank();
			else w.newline();
			emitBlock(w, n, depth);
			return;
		}
		// Inline. Raw content, or blocks inside an inline tag, stay exactly as typed.
		if (RAW_TAGS.has(n.name) || hasBlock(n.children, n.name)) {
			w.write(n.raw.open);
			w.verbatim(treeText(n.children) + (n.raw.close ?? ""));
			return;
		}
		w.write(n.raw.open);
		emitNodes(w, n.children, n.name, depth, false);
		w.depth = depth;
		w.write(n.raw.close ?? "");
	});
}

function emitBlock(w: Writer, n: Tag, depth: number) {
	w.depth = depth;
	if (n.name === "*") {
		w.write(n.raw.open);
		return;
	}
	if (RAW_TAGS.has(n.name)) {
		w.write(n.raw.open);
		w.verbatim(treeText(n.children) + (n.raw.close ?? ""));
		w.newline();
		return;
	}
	const oneLine =
		!n.children.some((c) => rendersAsBlock(c, n.name)) &&
		!treeText(n.children).trim().includes("\n");
	w.write(n.raw.open);
	if (oneLine) {
		emitNodes(w, n.children, n.name, depth, true);
	} else {
		w.newline();
		emitNodes(w, n.children, n.name, depth + 1, true);
		w.newline();
	}
	w.depth = depth;
	w.write(n.raw.close ?? "");
	w.newline();
}

const sameLook = (a: string, b: string) =>
	renderBio(a, { icon: () => undefined }) === renderBio(b, { icon: () => undefined });

export function formatBio(input: string): string {
	const text = input.replace(/\r\n?/g, "\n");
	const w = writer();
	emitNodes(w, parseTree(text), null, 0, false);
	let out = w.out;
	if (!text.endsWith("\n")) out = out.replace(/\n+$/, "");
	return sameLook(out, text) ? out : input;
}
