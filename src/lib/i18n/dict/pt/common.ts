import type enCommon from "../en/common";

export default {
	"common.save": "Salvar",
	"common.cancel": "Cancelar",
	"common.close": "Fechar",
	"common.confirm": "Confirmar",
	"lang.switch_label": "Idioma",
	"common.items.one": "{count} item",
	"common.items.other": "{count} itens"
} satisfies Partial<Record<keyof typeof enCommon, string>>;
