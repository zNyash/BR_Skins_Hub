import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "A new look and a better search",
		pt: "Visual novo e uma busca melhor"
	},
	lines: [
		{
			text: {
				en: "I changed the default look to osu! rose and switched the site to Figtree.",
				pt: "Mudei o visual padrão para osu! rose e troquei a fonte do site para Figtree."
			}
		},
		{
			text: {
				en: "Search puts the closest matching players or skins first while you type.",
				pt: "A busca coloca os players ou as skins mais parecidos no topo enquanto você digita."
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
				en: "Signed-in players can report a player, skin or linked device from its page.",
				pt: "Quem está conectado pode reportar um player, uma skin ou um dispositivo vinculado pela página dele."
			}
		}
	]
};

export default update;
