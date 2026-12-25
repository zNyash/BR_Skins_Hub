import type enCommon from "../en/common";

export default {
	"common.save": "Salvar",
	"common.cancel": "Cancelar",
	"common.close": "Fechar",
	"common.confirm": "Confirmar",
	"lang.item": "Idioma: {name}",
	"lang.switch_to": "Mudar para {name}",
	"common.hue": "Matiz",
	"common.hue_value": "Valor da matiz",
	"common.bigger_photo": "Foto maior de {title}",
	"common.just_now": "agora mesmo",
	"common.items.one": "{count} item",
	"common.items.other": "{count} itens",
	"inbox.label": "Mensagens",
	"inbox.unread": "Mensagens, {count} não lidas",
	"inbox.empty": "Nenhuma mensagem ainda",
	"inbox.approved": "Aprovada: {skin}",
	"inbox.declined": "Recusada: {skin}",
	"inbox.profile_created":
		"Bem-vindo! Sua página está pronta. Ligue o modo de edição para adicionar suas skins e seu setup.",
	"inbox.signup_cap":
		"O limite de páginas novas por hora foi atingido. Alguns jogadores entraram sem ganhar uma.",
	"inbox.report_resolved": "Sua denúncia sobre {name} foi resolvida",
	"inbox.report_dismissed": "Sua denúncia sobre {name} foi descartada",
	"inbox.report_resolved_generic": "Sua denúncia foi resolvida",
	"inbox.report_dismissed_generic": "Sua denúncia foi descartada",
	"inbox.delete": "Apagar mensagem"
} satisfies Partial<Record<keyof typeof enCommon, string>>;
