import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Make your page yours",
		pt: "Deixa sua página com a sua cara"
	},
	lines: [
		{
			text: {
				en: "You can pick a color theme for your profile, and visitors see it too.",
				pt: "Agora dá pra escolher um tema de cores pro seu perfil, e quem visita vê o mesmo visual."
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
				en: "The full theme editor lets you adjust the colors and preview your page while you work.",
				pt: "No editor completo, você ajusta as cores e acompanha a prévia da página enquanto mexe."
			}
		},
		{
			text: {
				en: "Settings now open in a window, with a Save button for your changes.",
				pt: "As Configurações agora abrem numa janela com um botão Salvar pras suas mudanças."
			}
		}
	]
};

export default update;
