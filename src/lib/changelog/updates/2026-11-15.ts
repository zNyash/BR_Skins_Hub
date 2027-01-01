import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Search with filters", pt: "Busca com filtros" },
	lines: [
		{
			text: {
				en: "The search takes filters now, like only the players who filled in their setup.",
				pt: "A busca agora aceita filtros, tipo só os players que preencheram o setup."
			},
			link: { href: "/?q=has:setup", label: { en: "Try has:setup", pt: "Testar has:setup" } }
		},
		{
			text: {
				en: "It works on skins too, and your search stays in the link, so you can send the same list to someone.",
				pt: "Também funciona nas skins, e sua busca fica no link, então dá pra mandar a mesma lista pra alguém."
			},
			link: {
				href: "/skins?q=sort:downloads",
				label: { en: "Most downloaded skins", pt: "Skins mais baixadas" }
			}
		},
		{
			text: {
				en: "Your page has an Edit button, and with it on you can drag your skins into order.",
				pt: "Sua página tem um botão Editar, e com ele ligado dá pra arrastar suas skins pra ordem que quiser."
			}
		}
	]
} satisfies ChangelogUpdate;
