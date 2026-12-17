import { describe, expect, it } from "vitest";
import { orderMods } from "./playerSkins";

describe("playerSkins", () => {
	it("orders and dedupes mods by the osu! list", () => {
		expect(orderMods(["DT", "HD", "DT", "NM"])).toEqual(["NM", "HD", "DT"]);
	});
});
