import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Now in Portuguese", pt: "Agora em português" },
	lines: [
		{
			text: {
				en: "The whole site is in Portuguese and English. Switch it with the flag at the top.",
				pt: "O site inteiro está em português e inglês. Troque na bandeira lá em cima."
			}
		},
		{
			text: {
				en: "Show the keys you play osu! with on your keyboard card.",
				pt: "Mostre no card do teclado as teclas que você usa no osu!."
			}
		},
		{
			text: {
				en: "You edit your setup right on the cards now, instead of in a separate window.",
				pt: "Agora você edita o setup direto nos cards, em vez de numa janela separada."
			}
		},
		{
			text: {
				en: "Player and skin links show a preview image when you send them on Discord or anywhere else.",
				pt: "Links de players e skins mostram uma imagem de prévia quando você manda no Discord ou em qualquer outro lugar."
			}
		},
		{
			text: {
				en: "The home page shows who was active recently.",
				pt: "A página inicial mostra quem esteve ativo recentemente."
			},
			link: { href: "/", label: { en: "See who", pt: "Ver quem" } }
		}
	]
} satisfies ChangelogUpdate;
