import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "New skin page and players list", pt: "Página de skin e lista de players novas" },
	image: {
		src: "/changelog-images/2026-12-25.webp",
		width: 1344,
		height: 840,
		alt: {
			en: "A skin's page, with a large screenshot beside the download button and the players who use it.",
			pt: "A página de uma skin, com uma imagem grande ao lado do botão de download e dos players que usam ela."
		}
	},
	lines: [
		{
			text: {
				en: "A skin's page shows the whole image, with the details and the download beside it.",
				pt: "A página da skin mostra a imagem inteira, com os detalhes e o download do lado."
			}
		},
		{
			text: {
				en: "It also shows other skins that the same players use, so you can find more like it.",
				pt: "Ela também mostra outras skins que os mesmos players usam, pra você achar mais do tipo."
			}
		},
		{
			text: {
				en: "On the players list you can sort with one click, and pick which device shows on every row.",
				pt: "Na lista de players dá pra ordenar com um clique, e escolher qual dispositivo aparece em cada linha."
			},
			link: { href: "/", label: { en: "Try it", pt: "Testar" } }
		}
	]
} satisfies ChangelogUpdate;
