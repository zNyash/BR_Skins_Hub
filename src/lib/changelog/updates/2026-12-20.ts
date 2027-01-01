import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Make your page yours", pt: "Deixe sua página com a sua cara" },
	image: {
		src: "/changelog-images/2026-12-20.webp",
		width: 1344,
		height: 840,
		alt: {
			en: "The theme editor open beside a player's page, with colors, intensity and layers.",
			pt: "O editor de tema aberto ao lado da página de um player, com cores, intensidade e camadas."
		}
	},
	lines: [
		{
			text: {
				en: "Build your own color theme, and everyone who visits your page sees it.",
				pt: "Monte seu próprio tema de cores, e todo mundo que visita sua página vê ele."
			}
		},
		{
			text: {
				en: "Want to go deep? The full editor changes each color, shows it live on your page and has undo.",
				pt: "Quer ir a fundo? O editor completo muda cada cor, mostra na hora na sua página e dá pra desfazer."
			}
		},
		{
			text: {
				en: "Like someone's theme? If they let others copy it, you can use it on your page too.",
				pt: "Gostou do tema de alguém? Se a pessoa deixar copiar, dá pra usar na sua página também."
			}
		},
		{
			text: {
				en: "Settings open in a window now, with one Save for everything.",
				pt: "As Configurações agora abrem numa janela, com um Salvar só pra tudo."
			}
		}
	]
} satisfies ChangelogUpdate;
