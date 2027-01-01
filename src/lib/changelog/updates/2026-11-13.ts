import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Show your setup", pt: "Mostre seu setup" },
	lines: [
		{
			text: {
				en: "Your page has a Setup tab now, for your tablet, mouse, keyboard, monitor, PC and in-game settings.",
				pt: "Sua página agora tem uma aba Setup, pro seu tablet, mouse, teclado, monitor, PC e configurações do jogo."
			}
		},
		{
			text: {
				en: "Use OpenTabletDriver? Import its settings.json and your area and filters fill themselves in.",
				pt: "Usa OpenTabletDriver? Importe o settings.json dele e sua área e seus filtros são preenchidos sozinhos."
			}
		},
		{
			text: {
				en: "Pick your device from the list and its photo shows up on the card. If it's not there, just type the name.",
				pt: "Escolha seu dispositivo na lista e a foto dele aparece no card. Se não estiver lá, é só digitar o nome."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "Tablets come from OpenTabletDriver's own configs, which the site checks every week. That was 363 tablets when I added it.",
				pt: "Os tablets vêm das configurações do próprio OpenTabletDriver, que o site confere toda semana. Eram 363 tablets quando adicionei isso."
			}
		},
		{
			text: {
				en: "Skin files get smaller before they're uploaded, and the images don't change by a single pixel. Missing SD images are made too, so skins don't break on lower resolutions.",
				pt: "Os arquivos das skins ficam menores antes do upload, e as imagens não mudam nem um pixel. As imagens SD que faltam também são criadas, pra skin não quebrar em resoluções menores."
			}
		},
		{
			text: {
				en: "I rebuilt the dashboard we use to manage the site, and now it works on phones.",
				pt: "Refiz o dashboard que a gente usa pra cuidar do site, e agora ele funciona no celular."
			}
		}
	]
} satisfies ChangelogUpdate;
