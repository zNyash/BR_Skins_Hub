// Imports only the parser, so pages that need a meta description don't ship the renderer.
import { BLOCK_TAGS, parseBio, type BioNode } from "./tree";

const NO_TEXT = new Set(["img", "imagemap", "youtube", "audio"]);

/** The description's words only (for link previews and meta descriptions). */
export function bioPlainText(text: string): string {
	let out = "";
	const visit = (nodes: BioNode[]) => {
		for (const n of nodes) {
			if (n.kind === "text") out += n.text;
			else if (n.kind === "tag" && !NO_TEXT.has(n.name)) {
				const block = BLOCK_TAGS.has(n.name);
				if (block) out += " ";
				visit(n.children);
				if (block) out += " ";
			}
		}
	};
	visit(parseBio(text));
	return out.replace(/\s+/g, " ").trim();
}
