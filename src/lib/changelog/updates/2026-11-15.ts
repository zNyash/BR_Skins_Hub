import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Search with filters",
		pt: "Busca com filtros"
	},
	lines: [
		{
			text: {
				en: "Filters and sorting now work in the player search, and the query stays in the URL so you can share the same list.",
				pt: "A busca de players agora tem filtros e ordenação, e o que você digitou fica no link pra compartilhar a mesma lista."
			},
			link: {
				href: "/",
				label: {
					en: "Search players",
					pt: "Buscar players"
				}
			}
		},
		{
			text: {
				en: "The Skins list uses the same search.",
				pt: "A lista de skins usa a mesma busca."
			},
			link: {
				href: "/skins",
				label: {
					en: "Search skins",
					pt: "Buscar skins"
				}
			}
		}
	]
};

export default update;
