import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Your tablet, drawn to scale",
		pt: "Seu tablet desenhado em escala"
	},
	lines: [
		{
			text: {
				en: "When the tablet size is set, its drawing shows the active area to scale, with both sizes in mm.",
				pt: "Quando o tamanho do tablet está definido, o desenho mostra a área ativa em escala, com as duas medidas em mm."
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
				en: "Click a linked device in Setup to see its photo, colors and details.",
				pt: "Clique num dispositivo vinculado no Setup para ver a foto, as cores e os detalhes dele."
			}
		}
	]
};

export default update;
