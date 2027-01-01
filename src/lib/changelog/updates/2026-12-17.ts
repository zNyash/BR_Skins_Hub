import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "Add your own skins", pt: "Adicione suas próprias skins" },
	lines: [
		{
			text: {
				en: "You don't have to ask us anymore: turn on Edit on your page and add any skin the site already has.",
				pt: "Não precisa mais pedir pra gente: ligue o Editar na sua página e adicione qualquer skin que já está no site."
			}
		},
		{
			text: {
				en: "Is it missing? Send a request with screenshots and a link, and the answer comes in your messages.",
				pt: "Ela não está aqui? Mande um pedido com imagens e um link, e a resposta chega nas suas mensagens."
			}
		},
		{
			text: {
				en: "If you're Brazilian and you've played for a while, your page is made the first time you log in.",
				pt: "Se você é brasileiro e já joga há um tempo, sua página é criada no seu primeiro login."
			}
		},
		{
			text: {
				en: "Pick the color of your mouse and keyboard, so the photo matches yours.",
				pt: "Escolha a cor do seu mouse e do seu teclado, pra foto ficar igual ao seu."
			}
		},
		{
			text: {
				en: "Skins can have more than one download link.",
				pt: "As skins podem ter mais de um link de download."
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "Skin images show a blurry version right away, then a smaller file sharpens it. Before, every card loaded the full-size image.",
				pt: "As imagens das skins mostram uma versão borrada na hora, e depois um arquivo menor deixa ela nítida. Antes, cada card carregava a imagem em tamanho original."
			}
		},
		{
			text: {
				en: "Public pages were loading the dashboard's text too. Without it, each page's text went from 57 KB to 28 KB.",
				pt: "As páginas públicas também carregavam os textos do dashboard. Sem eles, o texto de cada página foi de 57 KB pra 28 KB."
			}
		},
		{
			text: {
				en: "Making skin files smaller took about a minute for a big skin, on one processor core. Now it uses up to 8 at once.",
				pt: "Diminuir os arquivos de uma skin grande levava cerca de um minuto, em um núcleo do processador. Agora usa até 8 ao mesmo tempo."
			}
		}
	]
} satisfies ChangelogUpdate;
