// Autocomplete for the description editor, as in VS Code: tag names after `[`, open tags after
// `[/`, settings and their values inside a tag. `completeAt` is the pure part; `bioCompletions`
// plugs it into CodeMirror.

import type {
	Completion as CmCompletion,
	CompletionContext,
	CompletionSource
} from "@codemirror/autocomplete";
import type { IconData } from "@brskins/ui/lucide-icon";
import { english, type Translate } from "$lib/i18n/english";
import { FLAG_CODES, OSU_ICONS } from "../osu-icons";
import { EDITOR_TAG, EDITOR_TAGS, type EditorTag, type Values } from "./tags";

export type Completion = { label: string; detail?: string; info?: EditorTag; icon?: string };
export type CompletionResult = { from: number; options: Completion[] };

const INDENT = "    ";
const RAW = /\[(code|c|imagemap)(?=[\]= \t])[^\]\n]*\]|\[\/(code|c|imagemap)\]/gi;
const ANY_TAG = /\[(\/?)([a-z*]+)(?:[= \t][^\]\n]*)?\]/gi;

/** The osu! icons, then the flags, then the given (Lucide) names. */
function iconNames(lucide: readonly string[]): string[] {
	return [...Object.keys(OSU_ICONS), ...FLAG_CODES.map((c) => `flag-${c}`), ...lucide];
}

function valueOptions(values: Values | undefined, lucide: readonly string[]): Completion[] {
	if (values === "icon") return iconNames(lucide).map((name) => ({ label: name, icon: name }));
	if (!values || values === "free") return [];
	return values.map((label) => ({ label }));
}

/** The first sentence, for the line beside each suggestion. */
const summary = (text: string) => text.match(/^.*?[.;](?=\s|$)/)?.[0] ?? text;

/** True when `before` ends inside the content of a raw tag (`[code]`, `[c]`, `[imagemap]`). */
function inRaw(before: string): boolean {
	let open: string | null = null;
	for (const m of before.matchAll(RAW)) {
		if (m[1] && !open) open = m[1].toLowerCase();
		else if (m[2] && open === m[2].toLowerCase()) open = null;
	}
	return open !== null;
}

/** Tags opened and not yet closed, innermost first. */
function openTags(before: string): string[] {
	const stack: string[] = [];
	for (const m of before.matchAll(ANY_TAG)) {
		const name = m[2].toLowerCase();
		const tag = EDITOR_TAG.get(name);
		if (!tag?.closes) continue;
		if (!m[1]) stack.push(name);
		else {
			const i = stack.lastIndexOf(name);
			if (i >= 0) stack.splice(i);
		}
	}
	return [...new Set(stack.reverse())];
}

export function completeAt(
	before: string,
	lucide: readonly string[],
	t: Translate = english
): CompletionResult | null {
	const lineStart = before.lastIndexOf("\n") + 1;
	const bracket = before.lastIndexOf("[");
	if (bracket < lineStart || before.indexOf("]", bracket) >= 0) return null;
	if (inRaw(before.slice(0, bracket))) return null;
	const seg = before.slice(bracket + 1);
	const end = before.length;

	let m = seg.match(/^\/([a-z*]*)$/i);
	if (m) {
		return {
			from: bracket + 2,
			options: openTags(before.slice(0, bracket)).map((label) => ({ label }))
		};
	}
	m = seg.match(/^([a-z*]*)$/i);
	if (m) {
		return {
			from: bracket + 1,
			options: EDITOR_TAGS.map((tag) => ({
				label: tag.name,
				detail: summary(t(tag.does)),
				info: tag
			}))
		};
	}
	const tag = EDITOR_TAG.get(seg.match(/^([a-z*]+)/i)?.[1].toLowerCase() ?? "");
	if (!tag) return null;
	const rest = seg.slice(tag.name.length);

	m = rest.match(/^=([^\s\]]*)$/);
	if (m) return { from: end - m[1].length, options: valueOptions(tag.value, lucide) };
	m = rest.match(/[ \t]([a-z-]+)=([^\s\]"]*)$/i);
	if (m) {
		const setting = tag.settings.find((s) => s.name === m![1].toLowerCase());
		return setting
			? { from: end - m[2].length, options: valueOptions(setting.values, lucide) }
			: null;
	}
	m = rest.match(/(?:^|[ \t])([a-z-]*)$/i);
	if (m && /[ \t]/.test(rest)) {
		const used = new Set([...rest.matchAll(/([a-z-]+)=/gi)].map((u) => u[1].toLowerCase()));
		const options = tag.settings.filter((s) => !used.has(s.name)).map((s) => ({ label: s.name }));
		return options.length ? { from: end - m[1].length, options } : null;
	}
	return null;
}

/** The whole tag for a name, and where the cursor goes in it. */
export function tagSnippet(name: string): { text: string; cursor: number } {
	const tag = EDITOR_TAG.get(name);
	const eq = tag?.needsValue ? "=" : "";
	const open = `[${name}${eq}]`;
	if (!tag?.closes) return { text: open, cursor: eq ? open.length - 1 : open.length };
	const close = `[/${name}]`;
	if (tag.block) {
		return {
			text: `${open}\n${INDENT}\n${close}`,
			cursor: eq ? open.length - 1 : open.length + 1 + INDENT.length
		};
	}
	return { text: open + close, cursor: eq ? open.length - 1 : open.length };
}

function svgNode(icon: IconData | undefined, name: string): Node {
	const el = document.createElement("span");
	el.className = "bio-cm-icon";
	if (icon) {
		el.innerHTML = `<svg viewBox="0 0 ${icon.width} ${icon.height}" aria-hidden="true">${icon.body}</svg>`;
	} else if (name.startsWith("flag-")) {
		const img = document.createElement("img");
		img.src = `/flags/${name.slice(5)}.svg`;
		img.alt = "";
		el.append(img);
	}
	return el;
}

function infoNode(tag: EditorTag, t: Translate): Node {
	const root = document.createElement("div");
	root.className = "bio-cm-info";
	const add = (tagName: string, text: string, className?: string) => {
		const el = document.createElement(tagName);
		el.textContent = text;
		if (className) el.className = className;
		root.append(el);
		return el;
	};
	add("strong", tag.doc.tag);
	add("p", t(tag.doc.does));
	for (const s of tag.doc.settings) add("p", `${s.name}: ${t(s.options)}`, "bio-cm-setting");
	add("pre", tag.doc.example);
	return root;
}

/** The CodeMirror source: opens on `[`, inside a tag's settings, or on Ctrl+Space. */
export function bioCompletions(options: {
	lucide: () => readonly string[];
	icon: (name: string) => IconData | undefined;
	t: Translate;
}): CompletionSource {
	return (context: CompletionContext) => {
		const before = context.state.sliceDoc(0, context.pos);
		const result = completeAt(before, options.lucide(), options.t);
		if (!result) return null;
		const typed = before.slice(result.from);
		if (!context.explicit && !typed && !/[[=\s/]$/.test(before)) return null;
		const tagNames = before[result.from - 1] === "[";
		return {
			from: result.from,
			validFor: /^[a-z0-9*-]*$/i,
			options: result.options.map((o): CmCompletion => {
				const option: CmCompletion & { icon?: string } = {
					label: o.label,
					detail: o.detail,
					type: o.icon ? "icon" : "tag"
				};
				if (o.info) option.info = () => infoNode(o.info!, options.t);
				if (o.icon) option.icon = o.icon;
				if (tagNames && o.info) {
					// Replace `[name` typed so far with the whole tag, cursor inside.
					option.apply = (view, _c, from, to) => {
						const { text, cursor } = tagSnippet(o.label);
						const start = from - 1;
						const line = view.state.doc.lineAt(start);
						const indent = line.text.match(/^\s*/)![0];
						const body = text.replaceAll("\n", `\n${indent}`);
						const extra = (text.slice(0, cursor).match(/\n/g)?.length ?? 0) * indent.length;
						view.dispatch({
							changes: { from: start, to, insert: body },
							selection: { anchor: start + cursor + extra }
						});
					};
				}
				return option;
			})
		};
	};
}

/** Draws the icon beside icon suggestions. Pass to `autocompletion({ addToOptions })`. */
export function iconOption(icon: (name: string) => IconData | undefined) {
	return {
		position: 20,
		render: (completion: CmCompletion & { icon?: string }) =>
			completion.icon ? svgNode(icon(completion.icon), completion.icon) : null
	};
}
