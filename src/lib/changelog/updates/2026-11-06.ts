import type { ChangelogUpdate } from "../types";

const update: ChangelogUpdate = {
	title: {
		en: "Edit your own profile",
		pt: "Edite seu próprio perfil"
	},
	lines: [
		{
			text: {
				en: "I added an Edit toggle to your player page. You can update your bio and links, pick a color, and reorder your skins.",
				pt: "Coloquei um botão de edição na página do player. Dá pra mudar a bio, os links e a cor, além de reordenar as skins."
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
				en: "You can hide skins from the first view too; visitors can still choose to show them all.",
				pt: "Também dá pra esconder skins da lista inicial; quem visita ainda pode escolher mostrar todas."
			}
		}
	]
};

export default update;
