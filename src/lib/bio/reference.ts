// Every tag the description understands: what it does, its settings, and an example. Shown on the
// staff reference page with each example rendered live; the editor's Formatting help reuses it.

export type BioTagDoc = {
	/** How it's written, e.g. `[notice]`. */
	tag: string;
	does: string;
	settings: { name: string; options: string }[];
	example: string;
};

export type BioTagGroup = { title: string; tags: BioTagDoc[] };

export const BIO_REFERENCE: BioTagGroup[] = [
	{
		title: "Text",
		tags: [
			{
				tag: "[b] [i] [u] [s]",
				does: "Bold, italic, underline and strikethrough. [strike] works like [s].",
				settings: [],
				example: "[b]bold[/b], [i]italic[/i], [u]underline[/u], [s]strike[/s]"
			},
			{
				tag: "[size]",
				does: "Text size, as a percent of normal.",
				settings: [{ name: "=number", options: "30 to 200; outside that it's clamped" }],
				example: "[size=150]big[/size] and [size=50]small[/size]"
			},
			{
				tag: "[color]",
				does: "Text color. Kept readable on every theme: too dark or too light shifts toward the text color.",
				settings: [{ name: "=color", options: "#rgb, #rrggbb, or a name like red, pink, gold" }],
				example: "[color=#ff66aa]pink[/color] and [color=gold]gold[/color]"
			},
			{
				tag: "[c]",
				does: "Inline code, in a monospace font.",
				settings: [],
				example: "Press [c]Ctrl + Shift + F[/c] to open settings."
			},
			{
				tag: "[spoiler]",
				does: "Hidden text, revealed by clicking it.",
				settings: [],
				example: "My rank is [spoiler]4 digits[/spoiler]."
			},
			{
				tag: "[br]",
				does: "A line break. Use it where a block would swallow the line breaks around it. Lowercase only, so [BR] stays text.",
				settings: [],
				example: "first line[br]second line"
			},
			{
				tag: "[icon]",
				does: "An icon inside text. No closing tag.",
				settings: [
					{
						name: "=name",
						options:
							"a Lucide icon (heart, star, …), mode-osu, mode-taiko, mode-catch, mode-mania, or flag-xx (flag-br, flag-pt, …)"
					}
				],
				example: "[icon=heart] osu! [icon=mode-osu] from Brazil [icon=flag-br]"
			}
		]
	},
	{
		title: "Blocks",
		tags: [
			{
				tag: "[heading]",
				does: "A heading. Line breaks and indentation around blocks never add space.",
				settings: [{ name: "=level", options: "none (largest), 2 or 3" }],
				example:
					"[heading]My setup[/heading]\n[heading=2]Tablet[/heading]\n[heading=3]Area[/heading]"
			},
			{
				tag: "[notice]",
				does: "A box that sets text apart. Notices nest, each plain one a layer lighter.",
				settings: [
					{ name: "type", options: "info, warning, danger or success: a color and its icon" },
					{ name: "color", options: "a hue from 0 to 360; overrides the type's color" },
					{ name: "icon", options: "any icon name, or none to remove the type's icon" }
				],
				example:
					"[notice type=info]\n    [title]About me[/title]\n    I play mostly HDDT.\n[/notice]\n[notice color=300 icon=star]\n    Any hue works.\n[/notice]"
			},
			{
				tag: "[title]",
				does: "A notice's title, written first inside it.",
				settings: [],
				example: "[notice]\n    [title]Rules[/title]\n    No spam.\n[/notice]"
			},
			{
				tag: "[box]",
				does: "A folded section, closed until clicked. The title can hold other tags.",
				settings: [{ name: "=title", options: "any text, BBCode included; may be empty" }],
				example: "[box=My skins]\n    whitecat 2.1, rafis HDDT\n[/box]"
			},
			{
				tag: "[spoilerbox]",
				does: "A folded section titled SPOILER.",
				settings: [],
				example: "[spoilerbox]\n    The secret map.\n[/spoilerbox]"
			},
			{
				tag: "[centre] [left] [right]",
				does: "Aligns what's inside.",
				settings: [],
				example: "[centre]Centred, like most osu! pages.[/centre]\n[right]Right-aligned.[/right]"
			},
			{
				tag: "[list]",
				does: "A list; each [*] starts an item. Text before the first [*] is the list's title.",
				settings: [{ name: "=anything", options: "numbered list; leave it off for bullets" }],
				example:
					"[list]Favourite mappers[*]Sotarks[*]Monstrata[/list]\n[list=1][*]Warm up[*]Farm[/list]"
			},
			{
				tag: "[quote]",
				does: "A quote, with who said it.",
				settings: [{ name: "=name", options: 'optional; shows "name wrote:"' }],
				example: '[quote="peppy"]Have fun.[/quote]'
			},
			{
				tag: "[code]",
				does: "A code block that keeps its spacing. With a language, it's labeled and colored.",
				settings: [
					{
						name: "lang",
						options:
							"a file extension: ts, js, json, css, html, py, lua, ini (skin.ini), cfg, yml, c, cpp, cs, rs, go, sql, …; others show as typed"
					}
				],
				example: "[code lang=ini]\n[General]\nName: whitecat\nCursorRotate: 0\n[/code]"
			}
		]
	},
	{
		title: "Links and media",
		tags: [
			{
				tag: "[url]",
				does: "A link, opened in a new tab. Only http and https links work; others keep just the text.",
				settings: [{ name: "=address", options: "optional; without it, the text is the address" }],
				example: "[url=https://osu.ppy.sh]osu![/url] or [url]https://osu.ppy.sh[/url]"
			},
			{
				tag: "[email]",
				does: "An email link.",
				settings: [{ name: "=address", options: "optional; without it, the text is the address" }],
				example: "[email]me@example.com[/email]"
			},
			{
				tag: "[profile]",
				does: "A link to an osu! profile.",
				settings: [
					{ name: "=id", options: "optional user id; without it, the text is the username" }
				],
				example: "[profile=2]peppy[/profile] and [profile]peppy[/profile]"
			},
			{
				tag: "[button]",
				does: "A link drawn as a button.",
				settings: [
					{ name: "=address", options: "http or https link" },
					{ name: "icon", options: "optional icon name, written after the address" }
				],
				example: "[button=https://osu.ppy.sh icon=download]Download skin[/button]"
			},
			{
				tag: "[img]",
				does: "An image, never wider than the page. Loads as you scroll to it.",
				settings: [],
				example: "[img]https://osu.ppy.sh/images/layout/osu-logo-white.svg[/img]"
			},
			{
				tag: "[imagemap]",
				does: "An image with clickable areas. First line: the image. Then one area per line: left top width height (percents), a link or #, and an optional title.",
				settings: [],
				example:
					"[imagemap]\nhttps://osu.ppy.sh/images/layout/osu-logo-white.svg\n0 0 50 100 https://osu.ppy.sh Left half\n50 0 50 100 # Not a link\n[/imagemap]"
			},
			{
				tag: "[youtube]",
				does: "A YouTube video, by its id. Past five videos, the rest become links.",
				settings: [],
				example: "[youtube]dQw4w9WgXcQ[/youtube]"
			},
			{
				tag: "[audio]",
				does: "An audio player; nothing loads until play is pressed.",
				settings: [],
				example: "[audio]https://example.com/song.mp3[/audio]"
			}
		]
	}
];
