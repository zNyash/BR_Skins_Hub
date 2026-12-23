// Every tag the description understands: what it does, its settings, and an example. The prose is
// dictionary keys, so the Docs page, Formatting help and the editor's autocomplete follow the
// viewer's language; examples are BBCode and stay as they are.

import type { TKey } from "$lib/i18n/dict";
import type { Translate } from "$lib/i18n/english";

type Doc<Text> = {
	/** How it's written, e.g. `[notice]`. */
	tag: string;
	does: Text;
	settings: {
		name: string;
		options: Text;
		/** A BR Skins Hub addition to an osu! tag. */ ours?: boolean;
	}[];
	example: string;
	/** BR Skins Hub only: osu! doesn't have it. */
	ours?: boolean;
};
type Group<Text> = { title: Text; tags: Doc<Text>[] };

export type BioTagDoc = Doc<string>;
export type BioTagGroup = Group<string>;

/** The reference in the viewer's language. */
export function bioReference(t: Translate): BioTagGroup[] {
	return BIO_REFERENCE.map((g) => ({
		title: t(g.title),
		tags: g.tags.map((tag) => ({
			...tag,
			does: t(tag.does),
			settings: tag.settings.map((s) => ({ ...s, options: t(s.options) }))
		}))
	}));
}

export const BIO_REFERENCE: Group<TKey>[] = [
	{
		title: "bio.ref.group.text",
		tags: [
			{
				tag: "[b] [i] [u] [s]",
				does: "bio.ref.b.does",
				settings: [],
				example: "[b]bold[/b], [i]italic[/i], [u]underline[/u], [s]strike[/s]"
			},
			{
				tag: "[size]",
				does: "bio.ref.size.does",
				settings: [{ name: "=number", options: "bio.ref.size.number" }],
				example: "[size=150]big[/size] and [size=50]small[/size]"
			},
			{
				tag: "[color]",
				does: "bio.ref.color.does",
				settings: [{ name: "=color", options: "bio.ref.color.color" }],
				example: "[color=#ff66aa]pink[/color] and [color=gold]gold[/color]"
			},
			{
				tag: "[c]",
				does: "bio.ref.c.does",
				settings: [],
				example: "Press [c]Ctrl + Shift + F[/c] to open settings."
			},
			{
				tag: "[spoiler]",
				does: "bio.ref.spoiler.does",
				settings: [],
				example: "My rank is [spoiler]4 digits[/spoiler]."
			},
			{
				tag: "[br]",
				ours: true,
				does: "bio.ref.br.does",
				settings: [],
				example: "first line[br]second line"
			},
			{
				tag: "[icon]",
				ours: true,
				does: "bio.ref.icon.does",
				settings: [
					{
						name: "=name",
						options: "bio.ref.icon.name"
					}
				],
				example: "[icon=heart] osu! [icon=mode-osu] from Brazil [icon=flag-br]"
			}
		]
	},
	{
		title: "bio.ref.group.blocks",
		tags: [
			{
				tag: "[heading]",
				does: "bio.ref.heading.does",
				settings: [{ name: "=level", options: "bio.ref.heading.level", ours: true }],
				example:
					"[heading]My setup[/heading]\n[heading=2]Tablet[/heading]\n[heading=3]Area[/heading]"
			},
			{
				tag: "[notice]",
				does: "bio.ref.notice.does",
				settings: [
					{ name: "type", options: "bio.ref.notice.type", ours: true },
					{ name: "color", options: "bio.ref.notice.color", ours: true },
					{ name: "icon", options: "bio.ref.notice.icon", ours: true }
				],
				example:
					"[notice type=info]\n    [title]About me[/title]\n    I play mostly HDDT.\n[/notice]\n[notice color=300 icon=star]\n    Any hue works.\n[/notice]"
			},
			{
				tag: "[title]",
				ours: true,
				does: "bio.ref.title.does",
				settings: [],
				example: "[notice]\n    [title]Rules[/title]\n    No spam.\n[/notice]"
			},
			{
				tag: "[box]",
				does: "bio.ref.box.does",
				settings: [{ name: "=title", options: "bio.ref.box.title" }],
				example: "[box=My skins]\n    whitecat 2.1, rafis HDDT\n[/box]"
			},
			{
				tag: "[spoilerbox]",
				does: "bio.ref.spoilerbox.does",
				settings: [],
				example: "[spoilerbox]\n    The secret map.\n[/spoilerbox]"
			},
			{
				tag: "[centre] [left] [right]",
				does: "bio.ref.centre.does",
				settings: [],
				example: "[centre]Centred, like most osu! pages.[/centre]\n[right]Right-aligned.[/right]"
			},
			{
				tag: "[list]",
				does: "bio.ref.list.does",
				settings: [{ name: "=anything", options: "bio.ref.list.anything" }],
				example:
					"[list]Favourite mappers[*]Sotarks[*]Monstrata[/list]\n[list=1][*]Warm up[*]Farm[/list]"
			},
			{
				tag: "[quote]",
				does: "bio.ref.quote.does",
				settings: [{ name: "=name", options: "bio.ref.quote.name" }],
				example: '[quote="peppy"]Have fun.[/quote]'
			},
			{
				tag: "[code]",
				does: "bio.ref.code.does",
				settings: [
					{
						name: "lang",
						options: "bio.ref.code.lang",
						ours: true
					}
				],
				example: "[code lang=ini]\n[General]\nName: whitecat\nCursorRotate: 0\n[/code]"
			}
		]
	},
	{
		title: "bio.ref.group.links_and_media",
		tags: [
			{
				tag: "[url]",
				does: "bio.ref.url.does",
				settings: [{ name: "=address", options: "bio.ref.url.address" }],
				example: "[url=https://osu.ppy.sh]osu![/url] or [url]https://osu.ppy.sh[/url]"
			},
			{
				tag: "[email]",
				does: "bio.ref.email.does",
				settings: [{ name: "=address", options: "bio.ref.email.address" }],
				example: "[email]me@example.com[/email]"
			},
			{
				tag: "[profile]",
				does: "bio.ref.profile.does",
				settings: [{ name: "=id", options: "bio.ref.profile.id" }],
				example: "[profile=2]peppy[/profile] and [profile]peppy[/profile]"
			},
			{
				tag: "[button]",
				ours: true,
				does: "bio.ref.button.does",
				settings: [
					{ name: "=address", options: "bio.ref.button.address" },
					{ name: "icon", options: "bio.ref.button.icon" }
				],
				example: "[button=https://osu.ppy.sh icon=download]Download skin[/button]"
			},
			{
				tag: "[img]",
				does: "bio.ref.img.does",
				settings: [],
				example: "[img]https://osu.ppy.sh/images/layout/osu-logo-white.svg[/img]"
			},
			{
				tag: "[imagemap]",
				does: "bio.ref.imagemap.does",
				settings: [],
				example:
					"[imagemap]\nhttps://osu.ppy.sh/images/layout/osu-logo-white.svg\n0 0 50 100 https://osu.ppy.sh Left half\n50 0 50 100 # Not a link\n[/imagemap]"
			},
			{
				tag: "[youtube]",
				does: "bio.ref.youtube.does",
				settings: [],
				example: "[youtube]dQw4w9WgXcQ[/youtube]"
			},
			{
				tag: "[audio]",
				does: "bio.ref.audio.does",
				settings: [],
				example: "[audio]https://example.com/song.mp3[/audio]"
			}
		]
	}
];
