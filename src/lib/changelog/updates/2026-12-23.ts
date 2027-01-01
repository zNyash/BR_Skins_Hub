import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Use osu! BBCode on your page",
		pt: "Use BBCode do osu! na sua página"
	},
	lines: [
		{
			text: {
				en: "Profile descriptions now support osu! BBCode.",
				pt: "Agora as descrições de perfil aceitam BBCode do osu!."
			},
			link: {
				href: "/",
				label: {
					en: "Browse players",
					pt: "Ver players"
				}
			}
		},
		{
			text: {
				en: "I added an editor that highlights the tags and shows a live preview beside your text.",
				pt: "Fiz um editor que destaca as tags e mostra uma prévia ao lado do texto."
			}
		}
	]
};

export default update;
