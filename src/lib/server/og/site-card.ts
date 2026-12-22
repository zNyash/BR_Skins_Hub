import type { OgPalette } from "$lib/theme-color";
import logo from "$lib/assets/favicon.svg?inline";
import { h, type OgNode } from "./render";

export const LOGO_DATA_URL: string = logo;

// The one image for pages without their own: the lists, privacy, errors, skins without screenshots.
export function siteCard(p: OgPalette): OgNode {
	return h("div", {
		style: {
			width: "100%",
			height: "100%",
			display: "flex",
			flexDirection: "column",
			alignItems: "center",
			justifyContent: "center",
			background: p.crust,
			fontFamily: "Nunito Sans"
		},
		children: [
			h("img", { src: LOGO_DATA_URL, width: 160, height: 160 }),
			h("div", {
				style: {
					marginTop: 32,
					fontSize: 96,
					fontWeight: 800,
					letterSpacing: "-0.04em",
					color: p.text
				},
				children: "BR Skins Hub"
			}),
			h("div", {
				style: { marginTop: 16, fontSize: 36, color: p.muted },
				children: "Brazilian osu! players, their skins and setups"
			})
		]
	});
}
