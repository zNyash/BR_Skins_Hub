import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Show your setup",
		pt: "Seu setup no perfil"
	},
	lines: [
		{
			text: {
				en: "You can add your keyboard, tablet, mouse, monitor, in-game settings and PC to the Setup tab.",
				pt: "Agora dá pra colocar teclado, tablet, mouse, monitor, configurações do jogo e PC na aba Setup."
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
				en: "I added an OpenTabletDriver import, so the tablet area and filters can come from your settings.json.",
				pt: "Também dá pra importar a área e os filtros do tablet pelo settings.json do OpenTabletDriver."
			}
		},
		{
			text: {
				en: "Link a keyboard, tablet, mouse or monitor from the device catalog to show its photo on your page.",
				pt: "Vincule um teclado, tablet, mouse ou monitor do catálogo para mostrar a foto dele no seu Setup."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "Before upload, the browser shrinks images in .osk files and adds the SD copies that are missing.",
				pt: "Antes do upload, o navegador reduz as imagens do .osk e cria as cópias SD que estão faltando."
			}
		},
		{
			text: {
				en: "I set up the device catalog to sync tablet specs from OpenTabletDriver.",
				pt: "Configurei o catálogo de dispositivos para sincronizar os dados dos tablets pelo OpenTabletDriver."
			}
		},
		{
			text: {
				en: "The dashboard got a Devices tab to search, filter and edit the catalog.",
				pt: "O dashboard ganhou uma aba Dispositivos para buscar, filtrar e editar o catálogo."
			}
		}
	]
};

export default update;
