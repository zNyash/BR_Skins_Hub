import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Your tablet, drawn to scale", pt: "Seu tablet desenhado em escala" },
	image: {
		src: "/changelog-images/2026-12-28.webp",
		width: 1344,
		height: 840,
		alt: {
			en: "A Setup tab with a tablet drawn to scale: 152 × 95 mm, with an area of 85 × 58 mm.",
			pt: "Uma aba Setup com um tablet desenhado em escala: 152 × 95 mm, com uma área de 85 × 58 mm."
		}
	},
	lines: [
		{
			text: {
				en: "The tablet on the Setup tab was just a plain box. Now it's drawn to scale, with the sizes of the tablet and your area in mm.",
				pt: "O tablet na aba Setup era só uma caixa. Agora ele é desenhado em escala, com os tamanhos do tablet e da sua área em mm."
			}
		},
		{
			text: {
				en: "Click a device's name or photo to see it bigger, with its colors.",
				pt: "Clique no nome ou na foto de um dispositivo pra ver ele maior, com as cores."
			}
		}
	]
} satisfies ChangelogUpdate;
