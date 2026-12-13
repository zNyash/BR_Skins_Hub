import type enProfile from "../en/profile";

export default {
	// --- Player page: saving, Edit toggle, tabs ---
	"profile.saved": "Perfil salvo",
	"profile.save_failed": "Não deu pra salvar suas alterações",
	"profile.banner_relogin": "Entre de novo pra atualizar seu banner.",
	"profile.edit.off": "Editar",
	"profile.edit.on": "Editando",
	"profile.edit.title": "Mostrar os controles de edição nesta página",
	"profile.tab.settings": "Configurações",
	"profile.tab.settings_title": "Só você vê esta aba",
	"profile.settings.only_you": "Só você vê esta aba.",
	"profile.drag.title": "Arraste pra reordenar",
	"profile.drag.skin": "Arraste {name} pra reordenar",
	"profile.drag.skins_hint":
		"Pra arrastar as skins, ordene por Personalizado (sort:custom), do primeiro ao último, sem nenhuma busca",

	// --- Setup tab: cards ---
	"profile.card.keyboard": "Teclado",
	"profile.card.tablet": "Tablet",
	"profile.card.mouse": "Mouse",
	"profile.card.monitor": "Monitor",
	"profile.card.in_game": "In-game",
	"profile.card.pc": "PC",
	"profile.add.keyboard": "Adicionar teclado…",
	"profile.add.tablet": "Adicionar tablet…",
	"profile.add.mouse": "Adicionar mouse…",
	"profile.add.monitor": "Adicionar monitor…",
	"profile.add.in_game": "Adicionar configurações do jogo…",
	"profile.add.pc": "Adicionar PC…",

	// --- Setup tab: card editors ---
	"profile.field.model": "Modelo",
	"profile.field.area_w": "Largura da área",
	"profile.field.area_h": "Altura da área",
	"profile.field.center_x": "Centro X",
	"profile.field.center_y": "Centro Y",
	"profile.field.full_w": "Largura total",
	"profile.field.full_h": "Altura total",
	"profile.field.res_w": "Largura da resolução",
	"profile.field.res_h": "Altura da resolução",
	"profile.editor.from_catalog": "Do catálogo",
	"profile.editor.change": "Trocar",
	"profile.editor.clear": "Limpar",
	"profile.editor.main_client": "Client principal",
	"profile.editor.main_input": "Esse é meu input principal",
	"profile.rt.enabled": "Ligado",
	"profile.rt.disabled": "Desligado",
	"profile.rt.unsupported": "Sem suporte",
	"profile.editor.rt_press": "Ao apertar",
	"profile.editor.rt_release": "Ao soltar",
	"profile.editor.split_release": "Valor diferente pra soltar",
	"profile.editor.drive_type": "Tipo do disco {n}",
	"profile.editor.drive_name": "Nome do disco {n}",
	"profile.editor.drive_remove": "Remover disco {n}",
	"profile.editor.add_drive": "Adicionar disco",

	// --- Setup tab: osu! keys editor ---
	"profile.keys.slot": "Tecla {n}",
	"profile.keys.press": "Aperte uma tecla ou clique aqui…",
	"profile.keys.click_to_record": "Clique pra gravar",
	"profile.keys.recording_label": "Tecla {n}: aperte uma tecla ou clique aqui",
	"profile.keys.slot_label": "Tecla {n}: {key}. Clique pra gravar",
	"profile.keys.not_set": "vazia",
	"profile.keys.name_label": "Nome da tecla {n}",
	"profile.keys.placeholder": "ex.: Toque da caneta",
	"profile.keys.type_instead": "Digitar em vez disso",
	"profile.keys.record_instead": "Gravar em vez disso",
	"profile.keys.clear": "Limpar tecla {n}",

	// --- Setup tab: tablet editor ---
	"profile.tablet.model_section": "Modelo do tablet",
	"profile.tablet.no_area": "Coloque sua área pra ver ela no tablet",
	"profile.tablet.size": "Tamanho",
	"profile.tablet.centre": "Centro",
	"profile.tablet.full_size": "Tamanho do tablet",
	"profile.tablet.full_size_hint": "Pro desenho",
	"profile.tablet.full_width": "Largura total",
	"profile.tablet.full_height": "Altura total",
	"profile.tablet.filters": "Filtros",

	// --- Setup tab: OpenTabletDriver import ---
	"profile.import.button": "Importar",
	"profile.import.title": "Preencher pelo OpenTabletDriver",
	"profile.import.intro":
		"Escolha seu settings.json ou solte ele em qualquer lugar desta janela. Ele é lido no seu computador; só os filtros ligados entram.",
	"profile.import.choose": "Escolher settings.json",
	"profile.import.where": "Onde fica o arquivo",
	"profile.import.copy_path": "Copiar caminho",
	"profile.import.path_copied": "Caminho copiado",
	"profile.import.howto_windows":
		"Copie o caminho e cole ele no campo de nome do arquivo, na janela de escolher arquivo.",
	"profile.import.howto_mac":
		"Copie o caminho, depois na janela de escolher arquivo aperte Cmd+Shift+G e cole.",
	"profile.import.howto_linux":
		"Copie o caminho, depois na janela de escolher arquivo aperte Ctrl+L e cole.",
	"profile.import.drop": "Solte o settings.json pra preencher",
	"profile.import.pick_profile": "Esse arquivo tem vários tablets. Qual é o seu?",
	"profile.import.read_failed": "Não deu pra ler esse arquivo",
	"profile.import.not_otd": "Isso não parece um settings.json do OpenTabletDriver",
	"profile.import.unknown_tablet": "Tablet desconhecido",
	"profile.import.filled": "Preenchido a partir de {name}",
	"profile.import.linked": "Vinculado ao catálogo.",
	"profile.import.summary.one": "Área e {count} filtro importados.",
	"profile.import.summary.other": "Área e {count} filtros importados.",
	"profile.import.undo": "Desfazer",

	// --- Setup tab: tablet filters editor ---
	"profile.filters.empty": "Nenhum filtro. A maioria usa um filtro de smoothing, ou nenhum.",
	"profile.filters.untitled": "Filtro sem nome",
	"profile.filters.remove": "Remover {name}",
	"profile.filters.remove_untitled": "Remover filtro",
	"profile.filters.name": "Nome do filtro",
	"profile.filters.name_placeholder": "ex.: Radial Follow",
	"profile.filters.setting": "Configuração",
	"profile.filters.value": "Valor",
	"profile.filters.setting_name": "Nome da configuração {n}",
	"profile.filters.setting_value": "Valor da configuração {n}",
	"profile.filters.setting_remove": "Remover configuração {n}",
	"profile.filters.add_setting": "Adicionar configuração",
	"profile.filters.add": "Adicionar filtro",
	"profile.filters.custom": "Filtro personalizado",
	"profile.filters.blurb.antichatter":
		"Smoothing que deixa o cursor firme quando a caneta tá parada",
	"profile.filters.blurb.hawku_smoothing": "Smoothing simples, com uma configuração de latência",
	"profile.filters.blurb.noise_reduction": "Faz a média dos últimos reports pra cortar o jitter",
	"profile.filters.blurb.temporal_resampler":
		"Reamostra os reports numa taxa constante, com predição opcional",

	// --- Setup tab: tablet drawing caption ---
	"profile.diagram.centred": "Centralizada num tablet de {w} × {h} mm",
	"profile.diagram.centre_at": "Centro em {x} · {y}, num tablet de {w} × {h} mm",
	"profile.diagram.axis_at": "{axis} {value} mm",
	"profile.diagram.axis_centred": "{axis} no centro",

	// --- Device types (also the dashboard's device catalog) ---
	"profile.device.tablet": "Tablet",
	"profile.device.tablets": "Tablets",
	"profile.device.keyboard": "Teclado",
	"profile.device.keyboards": "Teclados",
	"profile.device.mouse": "Mouse",
	"profile.device.mice": "Mouses",
	"profile.device.monitor": "Monitor",
	"profile.device.monitors": "Monitores",
	"profile.device.tablet_count.one": "{count} tablet",
	"profile.device.tablet_count.other": "{count} tablets",
	"profile.device.keyboard_count.one": "{count} teclado",
	"profile.device.keyboard_count.other": "{count} teclados",
	"profile.device.mouse_count.one": "{count} mouse",
	"profile.device.mouse_count.other": "{count} mouses",
	"profile.device.monitor_count.one": "{count} monitor",
	"profile.device.monitor_count.other": "{count} monitores",

	// --- Skin options (the … menu on a skin while editing) ---
	"profile.skin.options": "Opções de {name}",
	"profile.skin.options_title": "Principal, oculta e mods",
	"profile.skin.main": "Skin principal",
	"profile.skin.hide": "Esconder da minha página",
	"profile.skin.mods": "Mods em que eu uso ela",
	"profile.skin.save_failed": "Não deu pra salvar a skin",

	// --- About and bio ---
	"profile.bio.too_long": "Sua bio tá muito longa",
	"profile.description.label": "Descrição",
	"profile.description.too_long": "Sua descrição tá muito longa",

	// --- Settings tab ---
	"profile.colors.title": "Cores",
	"profile.colors.hint": "Quem visita sua página vê ela nessa cor. Salve pela barra aqui embaixo.",
	"profile.prefs.title": "Preferências",
	"profile.prefs.my_color": "Minha cor em todo lugar",
	"profile.prefs.my_color_hint":
		"Usa a cor do seu perfil em todas as páginas, menos no perfil de outros jogadores.",
	"profile.prefs.saves_at_once": "As opções salvam assim que você muda.",
	"profile.prefs.save_failed": "Não deu pra salvar essa opção",
	"profile.tab_order.title": "Ordem das abas",
	"profile.tab_order.hint":
		"Mova as abas aqui ou arraste elas na barra de abas. A primeira abre por padrão.",
	"profile.tab_order.up": "Mover {tab} pra cima",
	"profile.tab_order.down": "Mover {tab} pra baixo",

	// --- Links editor (also the dashboard's player page) ---
	"profile.links.blank": "Preencha ou remova o link vazio",
	"profile.links.type": "Tipo de link",
	"profile.links.custom": "Outro",
	"profile.links.link": "Link",
	"profile.links.placeholder": "URL ou nome de usuário",
	"profile.links.remove": "Remover link",
	"profile.links.empty": "Nenhum link ainda.",
	"profile.links.blank_hint": "Preencha ou remova o link vazio antes de salvar.",
	"profile.links.add": "Adicionar link",

	// --- Unsaved bar (player page and dashboard) ---
	"profile.unsaved.message": "Cuidado — você tem alterações não salvas!",
	"profile.unsaved.reset": "Descartar",
	"profile.unsaved.save": "Salvar alterações",
	"profile.unsaved.saving": "Salvando"
} satisfies Partial<Record<keyof typeof enProfile, string>>;
