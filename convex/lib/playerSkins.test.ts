import { describe, expect, it } from "vitest";
import { orderMods, otherPlayers, skinPatch } from "./playerSkins";

describe("playerSkins", () => {
	it("orders and dedupes mods by the osu! list", () => {
		expect(orderMods(["DT", "HD", "DT", "NM"])).toEqual(["NM", "HD", "DT"]);
	});

	it("keeps only the keys given", () => {
		expect(skinPatch({ main: true })).toEqual({ main: true });
		expect(skinPatch({ mods: ["FL", "EZ"], hidden: false })).toEqual({
			mods: ["EZ", "FL"],
			hidden: false
		});
		expect(skinPatch({ mods: [] })).toEqual({ mods: [] });
	});

	it("lists the other players of a skin", () => {
		const byId = new Map([
			["a", { _id: "a" }],
			["b", { _id: "b" }]
		]);
		expect(
			otherPlayers([{ player_id: "a" }, { player_id: "b" }, { player_id: "x" }], byId, "a")
		).toEqual([{ _id: "b" }]);
	});
});
