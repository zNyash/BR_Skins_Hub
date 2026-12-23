// The description's BBCode as HTML. Every tag goes through one allowlist; anything else, or a known tag
// with a bad value, shows as typed. Every text and attribute is escaped, and only numbers we parsed
// reach a `style`.

import type { IconData } from "@brskins/ui/lucide-icon";
import { english, type Translate } from "$lib/i18n/english";
import { rgbToOklch, type Rgb } from "$lib/theme/color";
import { codeLanguage, highlightCode } from "./highlight";
import { safeHttpUrl } from "./links";
import { FLAG_CODES, OSU_ICONS } from "./osu-icons";
import { parseBio, sourceAt, type BioNode } from "./tree";

export type RenderOptions = {
	icon: (name: string) => IconData | undefined;
	/** The viewer's language, for the few words the renderer adds. English by default. */
	t?: Translate;
	/** Marks each rendered tag with `data-at`, where it starts in the text: the editor's scroll sync
	 *  lines the panes up on them. */
	sourceMap?: boolean;
};

type Tag = Extract<BioNode, { kind: "tag" }>;
type Ctx = {
	icon: RenderOptions["icon"];
	t: Translate;
	youtube: number;
	depth: number;
	sourceMap: boolean;
};
/** HTML, and whether it is a block (gets its own row) or inline (joins the text around it). */
type Out = [html: string, block: boolean];

const MAX_YOUTUBE = 5;
const LINK = 'target="_blank" rel="nofollow ugc noopener noreferrer"';

const ESCAPES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;"
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);
const text = (s: string) => esc(s).replace(/\n/g, "<br>");
/** A number for CSS, rounded and clamped. */
const num = (n: number, min: number, max: number, digits = 2) =>
	String(Number(Math.min(max, Math.max(min, n)).toFixed(digits)));

// The CSS names people actually write in osu! descriptions.
const NAMED_COLORS: Record<string, string> = {
	black: "000000",
	white: "ffffff",
	gray: "808080",
	grey: "808080",
	silver: "c0c0c0",
	red: "ff0000",
	darkred: "8b0000",
	crimson: "dc143c",
	maroon: "800000",
	salmon: "fa8072",
	coral: "ff7f50",
	orange: "ffa500",
	darkorange: "ff8c00",
	gold: "ffd700",
	yellow: "ffff00",
	olive: "808000",
	lime: "00ff00",
	green: "008000",
	darkgreen: "006400",
	teal: "008080",
	turquoise: "40e0d0",
	cyan: "00ffff",
	aqua: "00ffff",
	skyblue: "87ceeb",
	lightblue: "add8e6",
	blue: "0000ff",
	navy: "000080",
	indigo: "4b0082",
	purple: "800080",
	violet: "ee82ee",
	magenta: "ff00ff",
	fuchsia: "ff00ff",
	orchid: "da70d6",
	pink: "ffc0cb",
	hotpink: "ff69b4",
	deeppink: "ff1493",
	brown: "a52a2a"
};

function colorStyle(value: string): string | null {
	let hex =
		(Object.hasOwn(NAMED_COLORS, value.toLowerCase()) ? NAMED_COLORS[value.toLowerCase()] : null) ??
		/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)?.[1];
	if (!hex) return null;
	if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
	const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
	const { l, c, h } = rgbToOklch(rgb);
	return `--bio-color-l:${num(l / 100, 0, 1)};--bio-color-c:${num(c, 0, 0.4, 3)};--bio-color-h:${num(h, 0, 360, 0)}`;
}

const NOTICE_TYPES: Record<string, { hue: number; icon: string }> = {
	info: { hue: 240, icon: "info" },
	warning: { hue: 90, icon: "triangle-alert" },
	danger: { hue: 25, icon: "octagon-alert" },
	success: { hue: 145, icon: "circle-check" }
};
const FLAGS = new Set(FLAG_CODES);

/** Our osu! icons and flags, which need no fetching; everything else is a Lucide name. */
const isOwnIcon = (name: string) =>
	Object.hasOwn(OSU_ICONS, name) || (name.startsWith("flag-") && FLAGS.has(name.slice(5)));

/** An icon by name: our osu! set, then flags, then Lucide. Unknown names draw nothing. */
function iconHtml(name: string, cls: string, ctx: Ctx): string {
	const key = name.toLowerCase();
	if (key.startsWith("flag-") && FLAGS.has(key.slice(5)))
		return `<img class="${cls}" src="/flags/${key.slice(5)}.svg" alt="">`;
	const icon = Object.hasOwn(OSU_ICONS, key) ? OSU_ICONS[key] : ctx.icon(key);
	return icon
		? `<svg class="${cls}" viewBox="0 0 ${icon.width} ${icon.height}" aria-hidden="true">${icon.body}</svg>`
		: "";
}

/** `[button=url icon=x]`: the link, then named settings after it. */
function buttonValue(value: string): { url: string; icon: string | null } {
	const [url = "", ...rest] = value.trim().split(/\s+/);
	const icon = rest.map((r) => /^icon=(.+)$/i.exec(r)?.[1]).find(Boolean) ?? null;
	return { url, icon };
}

/** A notice's look: its type's or hue's color, and its icon (`icon=none` removes it). */
function noticeLook(tag: Tag): { type: string | null; hue: number | null; icon: string | null } {
	const typed = tag.attrs.type?.toLowerCase() ?? "";
	const type = Object.hasOwn(NOTICE_TYPES, typed) ? typed : null;
	const color = tag.attrs.color;
	const hue = color && /^\d{1,3}$/.test(color) && Number(color) <= 360 ? Number(color) : null;
	const named = tag.attrs.icon?.toLowerCase();
	const icon = named === "none" ? null : (named ?? (type ? NOTICE_TYPES[type].icon : null));
	return { type, hue, icon };
}

/** The tag's content when it is plain text (a link, an image address), else null. */
function onlyText(tag: Tag): string | null {
	let out = "";
	for (const c of tag.children) {
		if (c.kind !== "text") return null;
		out += c.text;
	}
	return out;
}

/** Content rows. `container` blocks (the root, box bodies, quotes…) always wrap text runs in a row. */
function flow(nodes: BioNode[], ctx: Ctx, container: boolean): string {
	const parts = nodes.map((n) => node(n, ctx));
	if (!container && !parts.some(([, block]) => block)) return parts.map(([html]) => html).join("");
	let out = "";
	let run = "";
	for (const [html, block] of parts) {
		if (!block) {
			run += html;
			continue;
		}
		if (run) out += `<div>${run}</div>`;
		run = "";
		out += html;
	}
	return run ? out + `<div>${run}</div>` : out;
}

function imagemap(tag: Tag): string | null {
	const lines = (onlyText(tag) ?? "")
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);
	const src = lines.length ? safeHttpUrl(lines[0]) : null;
	if (!src) return null;
	let areas = "";
	for (const line of lines.slice(1)) {
		const [x, y, w, h, link, ...title] = line.split(/\s+/);
		const box = [x, y, w, h].map((v) => (/^\d+(\.\d+)?$/.test(v ?? "") ? Number(v) : NaN));
		if (box.some(Number.isNaN) || !link) return null;
		const href = link === "#" ? null : safeHttpUrl(link);
		if (link !== "#" && !href) return null;
		const name = title.join(" ");
		const titleAttr = name ? ` title="${esc(name)}"` : "";
		const style = `left:${num(box[0], 0, 100)}%;top:${num(box[1], 0, 100)}%;width:${num(box[2], 0, 100)}%;height:${num(box[3], 0, 100)}%`;
		areas += href
			? `<a class="bio-imagemap-area" href="${esc(href)}"${titleAttr} style="${style}" ${LINK} aria-label="${esc(name || href)}"></a>`
			: `<span class="bio-imagemap-area"${titleAttr} style="${style}"></span>`;
	}
	return `<div class="bio-imagemap"><img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">${areas}</div>`;
}

function list(tag: Tag, ctx: Ctx): string {
	const title: BioNode[] = [];
	const items: BioNode[][] = [];
	for (const c of tag.children) {
		if (c.kind === "tag" && c.name === "*") items.push([]);
		else (items.length ? items[items.length - 1] : title).push(c);
	}
	const el = tag.value ? "ol" : "ul";
	const head = title.length ? `<div class="bio-list-title">${flow(title, ctx, false)}</div>` : "";
	return `${head}<${el} class="bio-list">${items.map((i) => `<li>${flow(i, ctx, false)}</li>`).join("")}</${el}>`;
}

function code(tag: Tag): string {
	const body = onlyText(tag) ?? "";
	const lang = tag.attrs.lang ? codeLanguage(tag.attrs.lang) : null;
	if (!lang) return `<pre class="bio-code">${esc(body)}</pre>`;
	const html = highlightCode(body, lang.ext) ?? esc(body);
	return `<div class="bio-code-block"><div class="bio-code-lang">${esc(lang.name)} <span>.${esc(lang.ext)}</span></div><pre class="bio-code">${html}</pre></div>`;
}

/** A neutral block one layer up from the neutral blocks around it. */
function fold(summary: string, tag: Tag, ctx: Ctx): string {
	const inner = { ...ctx, depth: ctx.depth + 1 };
	const body = flow(tag.children, inner, true);
	ctx.youtube = inner.youtube;
	return `<details class="bio-box" data-depth="${Math.min(inner.depth, 3)}"><summary>${summary}</summary><div class="bio-box-body">${body}</div></details>`;
}

function node(n: BioNode, ctx: Ctx): Out {
	const out = nodeHtml(n, ctx);
	const at = ctx.sourceMap ? sourceAt(n) : undefined;
	// Only a tag that rendered starts with an element; one shown as typed starts with its `[`.
	if (at === undefined || !out[0].startsWith("<")) return out;
	return [out[0].replace(/^<[a-z0-9]+/, (open) => `${open} data-at="${at}"`), out[1]];
}

function nodeHtml(n: BioNode, ctx: Ctx): Out {
	if (n.kind === "text") return [text(n.text), false];
	if (n.kind === "skip") return ["", false];
	const inner = () => flow(n.children, ctx, false);
	const asTyped = (): Out => [esc(n.raw.open) + inner() + esc(n.raw.close ?? ""), false];
	const value = n.value;

	switch (n.name) {
		case "b":
			return [`<strong>${inner()}</strong>`, false];
		case "i":
			return [`<em>${inner()}</em>`, false];
		case "u":
			return [`<u>${inner()}</u>`, false];
		case "s":
		case "strike":
			return [`<del>${inner()}</del>`, false];
		case "br":
			return ["<br>", false];

		case "size": {
			if (!value || !/^\d{1,4}$/.test(value)) return asTyped();
			return [
				`<span class="bio-size" style="font-size: ${num(Number(value), 30, 200, 0)}%">${inner()}</span>`,
				false
			];
		}
		case "color": {
			const style = value ? colorStyle(value) : null;
			return style
				? [`<span class="bio-color" style="${style}">${inner()}</span>`, false]
				: asTyped();
		}
		case "centre":
		case "left":
		case "right":
			return [
				`<div class="bio-align" data-align="${n.name}">${flow(n.children, ctx, true)}</div>`,
				true
			];

		case "url": {
			if (value !== null) {
				const href = safeHttpUrl(value);
				return [href ? `<a href="${esc(href)}" ${LINK}>${inner()}</a>` : inner(), false];
			}
			const href = safeHttpUrl(onlyText(n) ?? "");
			return href ? [`<a href="${esc(href)}" ${LINK}>${esc(href)}</a>`, false] : asTyped();
		}
		case "email": {
			const address = (value ?? onlyText(n) ?? "").trim();
			if (!/^[^\s@<>"'()[\]\\]+@[^\s@<>"'()[\]\\]+\.[^\s@<>"'()[\]\\]+$/.test(address))
				return asTyped();
			return [
				`<a href="mailto:${esc(address)}">${value !== null ? inner() : esc(address)}</a>`,
				false
			];
		}
		case "profile": {
			let href: string | null = null;
			if (value !== null)
				href = /^\d{1,12}$/.test(value) ? `https://osu.ppy.sh/users/${value}` : null;
			else {
				const name = (onlyText(n) ?? "").trim();
				if (/^[\w \-[\]]{1,32}$/.test(name))
					href = `https://osu.ppy.sh/users/@${encodeURIComponent(name)}`;
			}
			return href ? [`<a href="${esc(href)}" ${LINK}>${inner()}</a>`, false] : asTyped();
		}
		case "img": {
			const src = safeHttpUrl(onlyText(n) ?? "");
			if (!src) return asTyped();
			return [
				`<img class="bio-img" src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`,
				false
			];
		}
		case "imagemap": {
			const html = imagemap(n);
			return html ? [html, true] : asTyped();
		}
		case "youtube": {
			const id = (onlyText(n) ?? "").trim();
			if (!/^[\w-]{11}$/.test(id)) return asTyped();
			if (++ctx.youtube > MAX_YOUTUBE) {
				const href = `https://www.youtube.com/watch?v=${id}`;
				return [`<div><a href="${href}" ${LINK}>${href}</a></div>`, true];
			}
			return [
				`<iframe class="bio-embed" src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(ctx.t("profile.bio.youtube"))}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`,
				true
			];
		}
		case "audio": {
			const src = safeHttpUrl(onlyText(n) ?? "");
			return src
				? [`<audio class="bio-audio" controls preload="none" src="${esc(src)}"></audio>`, true]
				: asTyped();
		}

		case "box":
			// The title is BBCode too (osu! pages put [size] and [b] in it).
			return value === null ? asTyped() : [fold(flow(parseBio(value), ctx, false), n, ctx), true];
		case "spoilerbox":
			return [fold(esc(ctx.t("profile.bio.spoilerbox")), n, ctx), true];
		case "spoiler":
			return [
				`<label class="bio-spoiler"><input type="checkbox" class="bio-spoiler-toggle" aria-label="${esc(ctx.t("profile.bio.show_spoiler"))}">${inner()}</label>`,
				false
			];
		case "c":
			return [`<code class="bio-inline-code">${esc(onlyText(n) ?? "")}</code>`, false];
		case "code":
			return [code(n), true];
		case "list":
			return [list(n, ctx), true];
		case "heading": {
			const level = value === null ? 1 : value === "2" || value === "3" ? Number(value) : 0;
			if (!level) return asTyped();
			return [
				`<h${level + 1} class="bio-heading" data-level="${level}">${inner()}</h${level + 1}>`,
				true
			];
		}
		case "notice": {
			const { type, hue, icon } = noticeLook(n);
			// Colored notices keep one tint; only neutral ones step a layer up.
			const neutral = !type && hue === null;
			const inner = { ...ctx, depth: ctx.depth + (neutral ? 1 : 0) };
			const [first, ...rest] = n.children;
			const hasTitle = first?.kind === "tag" && first.name === "title";
			const title = hasTitle
				? `<div class="bio-notice-title">${flow(first.children, inner, false)}</div>`
				: "";
			const body = flow(hasTitle ? rest : n.children, inner, true);
			ctx.youtube = inner.youtube;
			const attrs =
				(type ? ` data-type="${type}"` : "") +
				(hue !== null ? ` style="--bio-h: ${hue}"` : "") +
				` data-depth="${Math.min(ctx.depth + 1, 3)}"`;
			const iconSvg = icon ? iconHtml(icon, "bio-notice-icon", ctx) : "";
			return [
				`<div class="bio-notice"${attrs}>${iconSvg}<div class="bio-notice-body">${title}${body}</div></div>`,
				true
			];
		}
		case "button": {
			const { url, icon } = buttonValue(value ?? "");
			const href = safeHttpUrl(url);
			if (!href) return [inner(), false];
			return [
				`<a class="bio-button" href="${esc(href)}" ${LINK}>${icon ? iconHtml(icon, "bio-icon", ctx) : ""}${inner()}</a>`,
				false
			];
		}
		case "icon":
			return value ? [iconHtml(value, "bio-icon", ctx), false] : asTyped();
		case "quote": {
			const name = value?.replace(/^"(.*)"$/, "$1").trim();
			const author = name
				? `<div class="bio-quote-author">${esc(ctx.t("profile.bio.wrote", { name }))}</div>`
				: "";
			return [
				`<blockquote class="bio-quote">${author}${flow(n.children, ctx, true)}</blockquote>`,
				true
			];
		}
	}
	return asTyped();
}

/** The description as HTML, `<div class="bio">…</div>`. */
export function renderBio(text: string, options: RenderOptions): string {
	const ctx: Ctx = {
		icon: options.icon,
		t: options.t ?? english,
		youtube: 0,
		depth: 0,
		sourceMap: options.sourceMap ?? false
	};
	return `<div class="bio">${flow(parseBio(text), ctx, true)}</div>`;
}

function walk(nodes: BioNode[], visit: (tag: Tag) => void) {
	for (const n of nodes) {
		if (n.kind !== "tag") continue;
		visit(n);
		walk(n.children, visit);
	}
}

/** The Lucide icons the description uses, lowercased, for the server to fetch before rendering. */
export function bioIconNames(text: string): string[] {
	const names = new Set<string>();
	walk(parseBio(text), (tag) => {
		let name: string | null = null;
		if (tag.name === "icon") name = tag.value;
		else if (tag.name === "notice") name = noticeLook(tag).icon;
		else if (tag.name === "button") name = buttonValue(tag.value ?? "").icon;
		if (name && !isOwnIcon(name.toLowerCase())) names.add(name.toLowerCase());
	});
	return [...names];
}
