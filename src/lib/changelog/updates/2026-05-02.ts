import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "The new BR Skins Hub",
		pt: "O novo BR Skins Hub"
	},
	lines: [
		{
			text: {
				en: "I rebuilt the site around a list of Brazilian osu! players. You can search for players and open their pages.",
				pt: "Refiz o site em volta de uma lista de jogadores brasileiros de osu!. Dá pra buscar e abrir a página de cada um."
			},
			link: {
				href: "/",
				label: {
					en: "Browse players",
					pt: "Ver jogadores"
				}
			}
		},
		{
			text: {
				en: "Skins have their own pages now, so you can browse them separately from player profiles.",
				pt: "As skins também têm páginas próprias, separadas dos perfis dos jogadores."
			},
			link: {
				href: "/skins",
				label: {
					en: "Browse skins",
					pt: "Ver skins"
				}
			}
		}
	]
};

export default update;
