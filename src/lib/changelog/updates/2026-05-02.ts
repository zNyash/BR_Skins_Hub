import type { ChangelogUpdate } from "../types";

export default {
	title: { en: "The new BR Skins Hub", pt: "O novo BR Skins Hub" },
	lines: [
		{
			text: {
				en: "I started the site over from scratch. It lists Brazilian osu! players and the skins each one uses.",
				pt: "Refiz o site do zero. Ele lista players brasileiros de osu! e as skins que cada um usa."
			},
			link: { href: "/", label: { en: "See the players", pt: "Ver os players" } }
		},
		{
			text: {
				en: "Every skin has its own page too, with screenshots, the download and who uses it.",
				pt: "Cada skin também tem sua própria página, com imagens, o download e quem usa."
			},
			link: { href: "/skins", label: { en: "See the skins", pt: "Ver as skins" } }
		},
		{
			text: {
				en: "You log in with your osu! account, so there's no new password to make.",
				pt: "Você entra com sua conta do osu!, então não precisa criar outra senha."
			}
		}
	]
} satisfies ChangelogUpdate;
