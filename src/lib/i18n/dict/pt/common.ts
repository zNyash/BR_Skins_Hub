import type enCommon from "../en/common";

export default {
	"common.save": "Salvar",
	"common.cancel": "Cancelar",
	"common.close": "Fechar",
	"common.confirm": "Confirmar",
	"lang.switch_label": "Idioma",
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
	"inbox.delete": "Apagar mensagem"
} satisfies Partial<Record<keyof typeof enCommon, string>>;
