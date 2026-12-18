import { describe, expect, it } from "vitest";
import { ogPalette } from "$lib/theme-color";
import { backgroundCandidates, playerCard } from "./player-card";
import type { OgNode } from "./render";

function nodes(node: OgNode | string | null | false | undefined): (OgNode | string)[] {
	if (!node) return [];
	if (typeof node === "string") return [node];
	const kids = node.props.children;
	return [node, ...(Array.isArray(kids) ? kids : [kids]).flatMap((k) => nodes(k ?? null))];
}
const texts = (node: OgNode) => nodes(node).filter((n): n is string => typeof n === "string");

const p = ogPalette({ hue: 280, chroma: 1, theme: null });
const base = {
	name: "NYASH",
	skinCount: 13,
	mainSkin: "zdryash new",
	avatar: "data:image/png;base64,AA",
	background: null,
	bannerColor: "#6769c5"
};

describe("backgroundCandidates", () => {
	it("tries the main skin, then the first visible skin, then the banner", () => {
		expect(
			backgroundCandidates({
				cover_url: "c",
				skins: [
					{ main: false, hidden: false, preview_images: ["a"] },
					{ main: true, hidden: true, preview_images: ["hidden"] },
					{ main: true, hidden: false, preview_images: ["m", "m2"] }
				]
			})
		).toEqual(["m", "a", "c"]);
	});
});

describe("playerCard", () => {
	it("shows the name, the count, the main skin and the site", () => {
		expect(texts(playerCard(base, p))).toEqual(
			expect.arrayContaining(["NYASH", "13 skins", "zdryash new", "BR Skins Hub"])
		);
	});
});
