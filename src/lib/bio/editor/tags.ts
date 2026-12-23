// The tags as the editor sees them: which take a value or settings and what those can be, joined with
// their reference entry for the descriptions.

import type { TKey } from "$lib/i18n/dict";
import { CODE_EXTENSIONS } from "../highlight";
import { BIO_REFERENCE } from "../reference";
import { BLOCK_TAGS } from "../tree";

/** A list of choices, any icon name, or anything typed (nothing to suggest). */
export type Values = readonly string[] | "icon" | "free";

type RefDoc = (typeof BIO_REFERENCE)[number]["tags"][number];

export type EditorTag = {
	name: string;
	/** Written on its own lines, content indented. */
	block: boolean;
	/** Has a closing tag. */
	closes: boolean;
	/** What `[tag=…]` takes; absent when the tag has no value. */
	value?: Values;
	/** The snippet leaves the value open: the tag doesn't work without one. */
	needsValue?: boolean;
	settings: { name: string; values: Values }[];
	does: TKey;
	doc: RefDoc;
};

type Extra = Partial<Pick<EditorTag, "value" | "needsValue" | "settings" | "block" | "closes">>;

const EXTRAS: Record<string, Extra> = {
	size: { value: "free", needsValue: true },
	color: { value: "free", needsValue: true },
	url: { value: "free", needsValue: true },
	email: { value: "free" },
	profile: { value: "free" },
	box: { value: "free", needsValue: true },
	list: { value: ["1"] },
	quote: { value: "free" },
	heading: { value: ["2", "3"] },
	button: { value: "free", needsValue: true, settings: [{ name: "icon", values: "icon" }] },
	icon: { value: "icon", needsValue: true, closes: false },
	notice: {
		settings: [
			{ name: "type", values: ["info", "warning", "danger", "success"] },
			{ name: "color", values: "free" },
			{ name: "icon", values: "icon" }
		]
	},
	code: { settings: [{ name: "lang", values: CODE_EXTENSIONS }] },
	br: { closes: false },
	"*": { closes: false, block: false },
	// Blocks by layout, but their content is one line: the snippet stays inline.
	title: { block: false },
	youtube: { block: false },
	audio: { block: false }
};

/** Each tag of a reference entry, e.g. `[b] [i] [u] [s]` gives four; `[strike]` and `[*]` are
 *  documented inside other entries. */
function namesOf(doc: RefDoc): string[] {
	const names = [...doc.tag.matchAll(/\[([a-z*]+)\]/gi)].map((m) => m[1].toLowerCase());
	if (names.includes("s")) names.push("strike");
	if (names.includes("list")) names.push("*");
	return names;
}

export const EDITOR_TAGS: EditorTag[] = BIO_REFERENCE.flatMap((group) =>
	group.tags.flatMap((doc) =>
		namesOf(doc).map((name): EditorTag => {
			const extra = EXTRAS[name] ?? {};
			return {
				name,
				block: extra.block ?? BLOCK_TAGS.has(name),
				closes: extra.closes ?? true,
				value: extra.value,
				needsValue: extra.needsValue,
				settings: extra.settings ?? [],
				does: doc.does,
				doc
			};
		})
	)
);

export const EDITOR_TAG: ReadonlyMap<string, EditorTag> = new Map(
	EDITOR_TAGS.map((tag) => [tag.name, tag])
);
