import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Write your page like on osu!", pt: "Escreva sua página igual no osu!" },
	lines: [
		{
			text: {
				en: "Your description takes osu! BBCode now, so you can bring over your osu! page.",
				pt: "Sua descrição agora aceita o BBCode do osu!, então dá pra trazer sua página de lá."
			}
		},
		{
			text: {
				en: "I added a few tags of our own too, for buttons, icons and notices.",
				pt: "Também coloquei umas tags nossas, pra botões, ícones e avisos."
			}
		},
		{
			text: {
				en: "The editor suggests the tags as you type, with a live preview beside it. There's even a Vim mode, if you're into that.",
				pt: "O editor sugere as tags enquanto você digita, com uma prévia ao vivo do lado. Tem até modo Vim, se você curte."
			}
		}
	]
} satisfies ChangelogUpdate;
