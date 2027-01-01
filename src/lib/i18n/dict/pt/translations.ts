import type enTranslations from "../en/translations";

export default {
	"translations.title": "Traduções",
	"translations.intro":
		"Corrija qualquer linha do site. Você vê as correções na hora, e todo mundo vê depois que forem publicadas.",
	"translations.publish": "Publicar",
	"translations.publish_update": "Atualizar pull request",
	"translations.publishing": "Publicando...",
	"translations.publish_unavailable": "Só funciona no site no ar",
	"translations.pull_request": "Ver o pull request",
	"translations.published.one": "{count} correção está no pull request",
	"translations.published.other": "{count} correções estão no pull request",
	"translations.publish_nothing": "Não falta nada para publicar",
	"translations.publish_skipped.one": "{count} ficou de fora porque o original mudou",
	"translations.publish_skipped.other": "{count} ficaram de fora porque os originais mudaram",
	"translations.search": "Busque por chave, inglês, português ou notas",
	"translations.filter_label": "Filtrar linhas",
	"translations.filter.untranslated": "Sem tradução",
	"translations.filter.waiting": "Não publicadas",
	"translations.filter.out_of_date": "Desatualizadas",
	"translations.filter.unused": "Sem uso",
	"translations.edit_english": "Editar inglês",
	"translations.english": "Inglês",
	"translations.portuguese": "Português",
	"translations.out_of_date_hint":
		"O original mudou depois dessa correção. Veja se ainda faz sentido e salve de novo para poder publicar.",
	"translations.fixed_by": "Corrigido por {name}",
	"translations.osu_id": "osu! {id}",
	"translations.original": "Original: {text}",
	"translations.missing": "Ainda sem tradução",
	"translations.still_fits": "Ainda serve",
	"translations.undo": "Desfazer",
	"translations.reset": "Voltar ao original",
	"translations.reset_title": "Voltar essa linha ao original?",
	"translations.reset_text":
		"A correção e o histórico dela são apagados, e o site volta a mostrar o texto original.",
	"translations.history": "Histórico",
	"translations.restore": "Restaurar",
	"translations.saved": "Salvo",
	"translations.reset_done": "Voltou ao original",
	"translations.restored": "Versão restaurada",
	"translations.deleted": "Apagada",
	"translations.delete": "Apagar",
	"translations.unused_intro":
		"Essas correções são de linhas que o site não tem mais. Elas não fazem nada, então pode apagá-las.",
	"translations.empty": "Nenhuma linha aqui"
} satisfies Partial<Record<keyof typeof enTranslations, string>>;
