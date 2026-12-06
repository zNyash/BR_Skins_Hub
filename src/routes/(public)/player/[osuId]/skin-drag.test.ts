import { describe, expect, it } from "vitest";
import { parseQuery } from "$lib/search/parse";
import { PLAYER_SKIN_LIST } from "$lib/hooks/list-query.svelte";
import { canDragSkins } from "./skin-drag";

const can = (q: string) => canDragSkins(parseQuery(q, PLAYER_SKIN_LIST));

describe("canDragSkins", () => {
	it("is on for the player's own order with no search", () => {
		expect(can("")).toBe(true);
		expect(can("sort:custom")).toBe(true);
	});

	it("is off for any other sort, text or filter", () => {
		expect(can("sort:custom-desc")).toBe(false);
		expect(can("abc")).toBe(false);
		expect(can("downloads:over(1)")).toBe(false);
		expect(can("sort:name")).toBe(false);
	});
});
