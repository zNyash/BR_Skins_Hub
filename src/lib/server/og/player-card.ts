import type { OgPalette } from "$lib/theme-color";
import { h, type OgNode } from "./render";
import { LOGO_DATA_URL } from "./site-card";

type CardSkin = { main: boolean; hidden: boolean; preview_images: string[] };

/** Backgrounds to try, best first: the main skin in play, any skin in play, the osu! banner. */
export function backgroundCandidates(player: { cover_url?: string; skins: CardSkin[] }): string[] {
	const visible = player.skins.filter((s) => !s.hidden);
	const main = visible.find((s) => s.main);
	const all = [main?.preview_images[0], visible[0]?.preview_images[0], player.cover_url];
	return [...new Set(all.filter((url): url is string => !!url))];
}

export type PlayerCardInput = {
	name: string;
	skinCount: number;
	mainSkin: string | null;
	avatar: string | null;
	background: string | null;
	bannerColor: string;
};

const oneLine = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };

// The "main skin hero": their main skin in play, signed by the player in the corner.
// Reference: .impeccable/mocks/decision/skin-hero.html.
export function playerCard(input: PlayerCardInput, p: OgPalette): OgNode {
	const { name, skinCount, mainSkin, avatar, background, bannerColor } = input;
	const fill = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" };
	return h("div", {
		style: {
			...fill,
			position: "relative",
			display: "flex",
			background: p.layer1,
			fontFamily: "Nunito Sans",
			color: p.text
		},
		children: [
			background && h("img", { src: background, style: { ...fill, objectFit: "cover" } }),
			// Scrims in the player's hue so the text always reads, whatever the screenshot.
			h("div", {
				style: {
					...fill,
					backgroundImage: `linear-gradient(to right, ${p.crust} 0%, ${p.crust}b3 45%, ${p.crust}00 75%)`
				}
			}),
			h("div", {
				style: {
					...fill,
					backgroundImage: `linear-gradient(to top, ${p.crust} 0%, ${p.crust}00 50%)`
				}
			}),
			h("div", {
				style: {
					position: "absolute",
					top: 40,
					left: 48,
					display: "flex",
					alignItems: "center",
					gap: 16
				},
				children: [
					h("img", { src: LOGO_DATA_URL, width: 56, height: 56 }),
					h("div", { style: { fontSize: 32, fontWeight: 800 }, children: "BR Skins Hub" })
				]
			}),
			skinCount > 0 &&
				h("div", {
					style: {
						position: "absolute",
						top: 40,
						right: 48,
						padding: "10px 24px",
						borderRadius: 999,
						background: p.accent,
						color: p.onAccent,
						fontSize: 28,
						fontWeight: 800
					},
					children: `${skinCount} ${skinCount === 1 ? "skin" : "skins"}`
				}),
			h("div", {
				style: {
					position: "absolute",
					left: 48,
					bottom: 48,
					display: "flex",
					alignItems: "center",
					gap: 32
				},
				children: [
					avatar &&
						h("img", {
							src: avatar,
							width: 160,
							height: 160,
							style: { borderRadius: 28, border: `6px solid ${bannerColor}` }
						}),
					h("div", {
						style: { display: "flex", flexDirection: "column", maxWidth: 880 },
						children: [
							h("div", {
								style: {
									...oneLine,
									fontSize: 96,
									fontWeight: 800,
									letterSpacing: "-0.04em",
									lineHeight: 1
								},
								children: name
							}),
							mainSkin &&
								h("div", {
									style: { display: "flex", marginTop: 12, fontSize: 36, color: p.muted },
									children: [
										h("div", { style: { marginRight: 10, flexShrink: 0 }, children: "plays" }),
										h("div", {
											style: { ...oneLine, color: p.accent, fontWeight: 800 },
											children: mainSkin
										})
									]
								})
						]
					})
				]
			})
		]
	});
}
