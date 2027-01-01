import type enErrors from "../en/errors";

export default {
	// --- General ---
	"errors.unexpected": "Algo deu errado (ref {ref})",
	"errors.not_found": "Não encontrado",
	"errors.request_failed": "A requisição falhou ({status})",
	"errors.rate_limited": "Muitas requisições, tente de novo em {seconds}s",

	// --- Access ---
	"errors.access.login": "Você precisa entrar primeiro",
	"errors.access.denied": "Você não tem acesso",
	"errors.access.owner_from_env":
		"O Owner é definido no ambiente do site, então o cargo dele não muda por aqui",
	"errors.access.server_secret": "Segredo do servidor inválido",
	"errors.player.no_own_page": "Você não tem uma página para alterar",
	"errors.player.username_mismatch": "Esse não é o seu nome de usuário no osu!",
	"errors.access.own_profile": "Você só pode editar o seu próprio perfil",
	"errors.access.own_setup": "Você só pode editar o seu próprio setup",
	"errors.access.own_skins": "Você só pode editar as suas próprias skins",
	"errors.access.own_skins_order": "Você só pode reordenar as suas próprias skins",
	"errors.access.own_requests": "Você precisa de um perfil pra pedir skins",
	"errors.request.limit": "Você já tem 3 pedidos esperando.",
	"errors.request.too_many_uploads":
		"Muitas capturas enviadas sem mandar um pedido. Tente de novo daqui a uma hora.",
	"errors.request.reason_too_long": "O motivo pode ter no máximo 300 caracteres.",
	"errors.request.bad_image": "Uma das capturas não foi enviada por você.",
	"errors.request.too_long": "Isso está longo demais.",
	"errors.request.not_found": "Esse pedido não existe mais.",

	// --- Themes ---
	"errors.theme.too_large": "Esse tema é grande demais para salvar",
	"errors.theme.not_found": "Esse tema não pode ser copiado",
	"errors.theme.copy_self": "Você não pode copiar o seu próprio tema",
	"errors.theme.bad_chroma": "Essa intensidade de cor não é um número válido",
	"errors.prefs.needs_site_theme": "Ative primeiro a sua cor no site todo",

	// --- Players and skins ---
	"errors.player.not_found": "Jogador não encontrado",
	"errors.player.deleted": "Esse jogador foi excluído. O Dono pode restaurar em Excluídos.",
	"errors.player.links_changed":
		"Seus links foram alterados em outro lugar. Recarregue a página pra ver e edite de novo.",
	"errors.skin.bad_sources": "Uma skin precisa de 1 a 10 links de download",
	"errors.skin.not_found": "Skin não encontrada",
	"errors.skin.not_used": "Esse jogador não usa essa skin",
	"errors.skin.list_changed":
		"Suas skins mudaram desde que a página carregou. Recarregue e tente de novo",
	"errors.user.not_found": "Usuário não encontrado",

	// --- osu! and files ---
	"errors.osu.no_user": "Nenhum usuário do osu! com o ID {id}",
	"errors.osu.no_page": "Seu perfil do osu! não tem userpage pra importar",
	"errors.osu.unreachable": "Não deu pra falar com o osu!, tente de novo daqui a pouco",
	"errors.drive.outside_skins": "Esse arquivo não está na pasta de skins",
	"errors.drive.not_configured": "O Google Drive não está configurado",

	// --- Devices ---
	"errors.device.not_found": "Dispositivo não encontrado",
	"errors.device.gone": "Esse dispositivo não existe mais",
	"errors.device.not_tablet": "Esse dispositivo não é um tablet",
	"errors.device.not_keyboard": "Esse dispositivo não é um teclado",
	"errors.device.not_mouse": "Esse dispositivo não é um mouse",
	"errors.device.not_monitor": "Esse dispositivo não é um monitor",
	"errors.device.name_required": "O nome é obrigatório",
	"errors.device.width_positive": "A largura precisa ser um número positivo",
	"errors.device.height_positive": "A altura precisa ser um número positivo",
	"errors.device.color_name_required": "Toda cor precisa de um nome",
	"errors.device.color_name_long": "O nome da cor pode ter no máximo {max} caracteres",
	"errors.device.duplicate_color": 'Já existe uma cor chamada "{name}"',
	"errors.device.too_many_colors": "Um dispositivo pode ter no máximo {max} cores",
	"errors.device.imported_type": "Tablets importados continuam sendo tablets",
	"errors.device.imported_delete":
		"Tablets importados não podem ser excluídos; a próxima sincronização os traria de volta",
	"errors.device.duplicate_tablet": 'Já existe um tablet chamado "{name}"',
	"errors.device.duplicate_keyboard": 'Já existe um teclado chamado "{name}"',
	"errors.device.duplicate_mouse": 'Já existe um mouse chamado "{name}"',
	"errors.device.duplicate_monitor": 'Já existe um monitor chamado "{name}"',
	"errors.device.model_empty": "O modelo está vazio",

	// --- Sessions ---
	"errors.session.not_found": "Essa sessão já foi encerrada",

	// --- Deleted page ---
	"errors.inbox.not_found": "Essa mensagem não existe mais.",
	"errors.deleted.not_deleted": "Isso não está excluído",

	// --- Reports ---
	"errors.report.not_found": "Denúncia não encontrada",
	"errors.report.handled": "Essa denúncia já foi resolvida",
	"errors.report.target_gone": "Isso não está mais no site",
	"errors.report.self": "Você não pode reportar sua própria página",
	"errors.report.duplicate": "Você já denunciou isso",
	"errors.report.too_many": "Você tem 5 denúncias abertas. Espere elas serem resolvidas primeiro",
	"errors.report.about_you": "Outra pessoa da equipe precisa cuidar dessa denúncia",
	"errors.report.reason": "Esse motivo não serve para o que você está denunciando",

	// --- Roadmap ---
	"errors.roadmap.not_empty": "O roadmap já tem cards",
	"errors.roadmap.card_not_found": "Card não encontrado",
	"errors.roadmap.title_required": "O título é obrigatório",
	"errors.roadmap.too_deep": "Isso deixaria o card aninhado fundo demais",
	"errors.roadmap.bad_icon": "O ícone precisa ser um nome de ícone do Lucide",
	"errors.roadmap.needs_itself": "Um card não pode depender de si mesmo",
	"errors.roadmap.cant_group": "Esses cards não podem ser agrupados desse jeito",

	// --- Translations page ---
	"errors.translation_empty": "A tradução não pode ficar vazia",
	"errors.translation_placeholders":
		"Mantenha as mesmas palavras entre {braces} da linha em inglês",
	"errors.translation_unknown_key": "Essa linha não existe mais",
	"errors.translation_publish_unavailable": "Só dá para publicar pelo site no ar",
	"errors.translation_publish_failed":
		"O GitHub não aceitou as correções. Nada foi perdido, então tente de novo daqui a pouco.",
	"errors.translation_no_version": "Essa versão não está mais no histórico",

	// --- Request validation ---
	"errors.bad_json": "O corpo da requisição precisa ser um JSON válido",
	"errors.invalid_field": "{field} {problem}",
	"errors.field.required": "é obrigatório",
	"errors.field.empty": "não pode ficar vazio",
	"errors.field.url": "precisa ser uma URL válida",
	"errors.field.osu_id": "precisa ser um ID do osu! válido",
	"errors.field.between": "precisa estar entre {min} e {max}",
	"errors.field.whole_number": "precisa ser um número inteiro",
	"errors.field.number": "precisa ser um número",
	"errors.field.positive": "precisa ser um número positivo",
	"errors.field.string": "precisa ser texto",
	"errors.field.list": "precisa ser uma lista",
	"errors.field.max_chars": "pode ter no máximo {max} caracteres",
	"errors.field.max_items": "pode ter no máximo {max} itens",
	"errors.field.max_mb": "pode ter no máximo {max} MB",
	"errors.field.bytes": "precisa ser um tamanho em bytes",
	"errors.field.one_of": "precisa ser um destes: {options}",
	"errors.field.known_badge": "precisa ser uma badge que existe",
	"errors.field.known_reason": "precisa ser um motivo que existe",
	"errors.field.badge_twice": "tem a mesma badge duas vezes",
	"errors.field.skin_twice": "não pode ter a mesma skin duas vezes",
	"errors.field.tabs_once": "precisa listar cada aba uma vez só",

	// --- Report dialog ---
	"errors.report_form.menu": "Mais opções pra {name}",
	"errors.report_form.open": "Reportar",
	"errors.report_form.dashboard": "Ver no dashboard",
	"errors.report_form.title": "Reportar {name}",
	"errors.report_form.description": "Um admin vai dar uma olhada e decidir o que fazer.",
	"errors.report_form.reason": "Motivo",
	"errors.report_form.pick_reason": "Escolha um motivo",
	"errors.report_form.note": "Observação (opcional)",
	"errors.report_form.note_placeholder": "O que está errado, pro admin não ter que adivinhar",
	"errors.report_form.send": "Enviar denúncia",
	"errors.report_form.sent": "Denúncia enviada",
	"errors.report_reason.wrong_info": "Informação errada",
	"errors.report_reason.inappropriate": "Inapropriado",
	"errors.report_reason.broken_download": "Download quebrado",
	"errors.report_reason.duplicate": "Duplicado",
	"errors.report_reason.other": "Outra coisa"
} satisfies Partial<Record<keyof typeof enErrors, string>>;
