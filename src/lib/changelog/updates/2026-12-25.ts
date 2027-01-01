import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "New skin page and players list",
		pt: "Nova página de skin e lista de players"
	},
	lines: [
		{
			text: {
				en: "I redrew the players list and the skin page.",
				pt: "Redesenhei a lista de players e a página de skin."
			},
			link: {
				href: "/skins",
				label: {
					en: "Browse skins",
					pt: "Ver skins"
				}
			}
		},
		{
			text: {
				en: "The players list has a Recently active row when you're not searching.",
				pt: "Quando você não está buscando, a lista mostra os players ativos recentemente no topo."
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
				en: "A skin page brings its screenshots, downloads and the players who use it together.",
				pt: "A página da skin reúne as imagens, os downloads e os players que usam essa skin."
			}
		}
	]
};

export default update;
