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
const holding = (node: OgNode, text: string) =>
	nodes(node).find((n): n is OgNode => typeof n !== "string" && n.props.children === text);

const p = ogPalette(280);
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

	it("drops empties and repeats", () => {
		expect(backgroundCandidates({ skins: [] })).toEqual([]);
		expect(
			backgroundCandidates({
				cover_url: "",
				skins: [{ main: true, hidden: false, preview_images: ["m"] }]
			})
		).toEqual(["m"]);
	});
});

describe("playerCard", () => {
	it("shows the name, the count, the main skin and the site", () => {
		expect(texts(playerCard(base, p))).toEqual(
			expect.arrayContaining(["NYASH", "13 skins", "zdryash new", "BR Skins Hub"])
		);
	});

	it("hides the count and the main skin line when there are none", () => {
		const empty = playerCard({ ...base, skinCount: 0, mainSkin: null, avatar: null }, p);
		expect(texts(empty).some((t) => /skin|plays/.test(t))).toBe(false);
	});

	it("says 1 skin", () => {
		expect(texts(playerCard({ ...base, skinCount: 1 }, p))).toContain("1 skin");
	});

	it("keeps long names on one line with an ellipsis", () => {
		for (const text of ["NYASH", "zdryash new"]) {
			expect(holding(playerCard(base, p), text)?.props.style).toMatchObject({
				whiteSpace: "nowrap",
				overflow: "hidden",
				textOverflow: "ellipsis"
			});
		}
	});
});
