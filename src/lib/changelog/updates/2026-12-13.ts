import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Now in Portuguese",
		pt: "Agora em português"
	},
	lines: [
		{
			text: {
				en: "The site now has Brazilian Portuguese too.",
				pt: "O site também está em português do Brasil."
			}
		},
		{
			text: {
				en: "You can add your osu! keybinds to the keyboard card and edit Setup cards where they appear.",
				pt: "Dá pra colocar as teclas que você usa no osu! no card do teclado e editar os cards do Setup sem tirar eles do lugar."
			}
		},
		{
			text: {
				en: "Player rows now turn into the profile when you open one, and Back reverses the transition.",
				pt: "Ao abrir um player, a linha se transforma no perfil, e Voltar desfaz a transição."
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
				en: "Player and skin links now get previews when you share them.",
				pt: "Os links de player e skin agora mostram uma prévia quando você compartilha."
			}
		}
	]
};

export default update;
