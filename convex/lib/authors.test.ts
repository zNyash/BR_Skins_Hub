import { describe, expect, it } from "vitest";
import { authorParts, findAuthor } from "./authors";

const players = [
	{ name: "nyash", osu_id: 1, previous_usernames: ["Vitor"] },
	{ name: "Cookiezi", osu_id: 2 },
	{ name: "chocomint", osu_id: 3, previous_usernames: ["vitor"] }
];

describe("findAuthor", () => {
	it("matches the current name, ignoring case and spaces", () => {
		expect(findAuthor("  COOKIEZI ", players)?.osu_id).toBe(2);
	});

	it("falls back to old names", () => {
		expect(findAuthor("Vitor", [players[0], players[1]])?.osu_id).toBe(1);
	});

	it("links nobody when the name fits two players or nobody", () => {
		expect(findAuthor("vitor", players)).toBeNull();
		expect(findAuthor("someone else", players)).toBeNull();
		expect(findAuthor(undefined, players)).toBeNull();
	});
});

describe("authorParts", () => {
	it("links each name in a list and keeps the separators as typed", () => {
		expect(authorParts("Hylu, someone & nyash", [...players, { name: "Hylu", osu_id: 4 }])).toEqual(
			[
				{ text: "Hylu", osu_id: 4 },
				{ text: ", " },
				{ text: "someone" },
				{ text: " & " },
				{ text: "nyash", osu_id: 1 }
			]
		);
	});

	it("shows an osu! profile URL as the player's name", () => {
		expect(authorParts("https://osu.ppy.sh/users/2", players)).toEqual([
			{ text: "Cookiezi", osu_id: 2 }
		]);
		expect(authorParts("https://osu.ppy.sh/users/99", players)).toEqual([
			{ text: "https://osu.ppy.sh/users/99" }
		]);
	});
});
