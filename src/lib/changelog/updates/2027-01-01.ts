import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Drag your tablet area", pt: "Arraste a área do seu tablet" },
	lines: [
		{
			text: {
				en: "When you edit your tablet, drag the area to move it, or a corner to resize it. Ctrl+Z undoes it.",
				pt: "Quando você edita seu tablet, arraste a área pra mover, ou um canto pra mudar o tamanho. Ctrl+Z desfaz."
			}
		},
		{
			text: {
				en: "Settings open on any page now, and they show everywhere you're logged in, so you can log out from there.",
				pt: "As Configurações agora abrem em qualquer página, e mostram todo lugar onde você está conectado, pra você sair por lá."
			}
		},
		{
			text: {
				en: "Too much motion? Or too little? Pick how much the site moves, at the bottom of any page.",
				pt: "Animação demais? Ou de menos? Escolha o quanto o site se mexe, no fim de qualquer página."
			}
		},
		{
			text: {
				en: "Going Back to the players or skins list puts you right where you were.",
				pt: "Voltar pra lista de players ou de skins te deixa bem onde você estava."
			}
		},
		{
			text: {
				en: "Ctrl+Enter opens the first search result, and now the search field tells you so.",
				pt: "Ctrl+Enter abre o primeiro resultado da busca, e agora o campo de busca avisa isso."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "Resizing the window was laggy. On the players list, the worst freeze went from around 200 ms to under 100.",
				pt: "Redimensionar a janela travava. Na lista de players, a pior travada foi de uns 200 ms pra menos de 100."
			}
		},
		{
			text: {
				en: "The site keeps the lists in memory, but any profile view used to clear them. Now only changes that matter do.",
				pt: "O site guarda as listas na memória, mas qualquer visita a um perfil apagava elas. Agora só o que realmente muda a lista faz isso."
			}
		}
	]
} satisfies ChangelogUpdate;
