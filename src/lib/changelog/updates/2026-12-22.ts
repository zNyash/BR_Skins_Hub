import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "A new look and a better search", pt: "Visual novo e uma busca melhor" },
	lines: [
		{
			text: {
				en: "The site is pink now! The default colors come from osu! lazer, and the font is Figtree.",
				pt: "O site agora é rosa! As cores padrão vêm do osu! lazer, e a fonte é a Figtree."
			}
		},
		{
			text: {
				en: "The search was so loose it looked broken. Now the closest match comes first, and a small typo is fine.",
				pt: "A busca era tão solta que parecia quebrada. Agora o resultado mais parecido vem primeiro, e um errinho de digitação não atrapalha."
			}
		},
		{
			text: {
				en: "See something wrong? Report a player, a skin or a device, and you get the answer in your messages.",
				pt: "Viu algo errado? Reporte um player, uma skin ou um dispositivo, e a resposta chega nas suas mensagens."
			}
		}
	]
} satisfies ChangelogUpdate;
