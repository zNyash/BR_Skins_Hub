import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Add your own skins",
		pt: "Adicione suas próprias skins"
	},
	lines: [
		{
			text: {
				en: "You can add skins from the hub to your own profile, or request one that's missing.",
				pt: "Agora dá pra adicionar skins do hub ao seu perfil ou pedir uma que ainda não está aqui."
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
				en: "Skin requests get an answer in your inbox, and linked keyboards or mice can show the color you use.",
				pt: "Os pedidos de skin recebem uma resposta na caixa de entrada, e teclados ou mouses vinculados podem mostrar a cor que você usa."
			}
		},
		{
			text: {
				en: "Skin pages can list more than one download source.",
				pt: "As páginas de skin podem ter mais de uma fonte de download."
			}
		},
		{
			text: {
				en: "If you meet the site's checks, signing in with osu! can create your page automatically.",
				pt: "Se você passar pelos critérios do site, entrar com o osu! pode criar sua página automaticamente."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "I let the .osk image optimizer use up to 8 workers at once.",
				pt: "Deixei o otimizador de imagens do .osk usar até 8 workers ao mesmo tempo."
			}
		},
		{
			text: {
				en: "Public pages no longer load translations used only by the dashboard and translation editor.",
				pt: "As páginas públicas deixaram de carregar as traduções usadas só pelo dashboard e pelo editor de traduções."
			}
		}
	]
};

export default update;
