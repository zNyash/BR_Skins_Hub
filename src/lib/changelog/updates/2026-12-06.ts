import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Skins and profiles, redrawn",
		pt: "Skins e perfis de cara nova"
	},
	lines: [
		{
			text: {
				en: "I redrew the skin cards and player pages.",
				pt: "Redesenhei os cards de skin e as páginas de player."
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
				en: "On a skin page, click a screenshot to open it full screen.",
				pt: "Na página da skin, clique numa imagem para abrir em tela cheia."
			}
		},
		{
			text: {
				en: "Player pages now show a Main badge and the skin's mods.",
				pt: "As páginas de player agora mostram a skin principal e os mods dela."
			},
			link: {
				href: "/",
				label: {
					en: "Browse players",
					pt: "Ver players"
				}
			}
		}
	]
};

export default update;
