import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Drag your tablet area",
		pt: "Arraste a área do seu tablet"
	},
	lines: [
		{
			text: {
				en: "You can drag the active area on the tablet drawing to move it, or drag a corner to resize it.",
				pt: "Dá pra arrastar a área ativa no desenho do tablet para mover, ou puxar um canto para redimensionar."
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
				en: "Settings can now open over any page, and you can check or end your sign-in sessions there.",
				pt: "Agora as Configurações abrem sobre qualquer página, e dá pra conferir ou encerrar suas sessões por lá."
			}
		},
		{
			text: {
				en: "I added an Animations setting, so you can choose System, Reduced or Full.",
				pt: "Adicionei a opção Animações, para você escolher entre Do sistema, Reduzidas ou Completas."
			}
		},
		{
			text: {
				en: "The players list loads 36 at a time, and Back keeps your place.",
				pt: "A lista de players carrega 36 por vez, e Voltar mantém você no mesmo lugar."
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
				en: "Search shows the Ctrl+Enter hint when there's a result to open.",
				pt: "A busca mostra o atalho Ctrl+Enter quando tem um resultado para abrir."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "I cut back the work the browser does when the window changes size.",
				pt: "Reduzi o trabalho do navegador quando o tamanho da janela muda."
			}
		},
		{
			text: {
				en: "The player and skin lists keep their cache when a change can't affect them.",
				pt: "As listas de players e skins mantêm o cache quando uma mudança não pode afetar o que aparece nelas."
			}
		}
	]
};

export default update;
