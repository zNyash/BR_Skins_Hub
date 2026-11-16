import { describe, expect, it } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { PlayerSkin } from "$lib/types";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import { DEVICE_LIST, PLAYER_LIST, PLAYER_SKIN_LIST, SKIN_LIST } from "./list-query.svelte";

const player = (over: Partial<Doc<"players">>) =>
	({ _id: "p", _creationTime: 0, name: "p", osu_id: 1, ...over }) as Doc<"players">;
const skin = (over: Partial<Doc<"skins">>) =>
	({
		_id: "s",
		_creationTime: 0,
		name: "s",
		download_url: "",
		download_count: 0,
		preview_images: [],
		...over
	}) as Doc<"skins">;

describe("default sorts", () => {
	it("PLAYER_SKIN_LIST defaults to custom ascending", () => {
		expect(parseQuery("", PLAYER_SKIN_LIST).sort).toEqual({ key: "custom", dir: "asc" });
	});

	it("SKIN_LIST defaults to uploaded descending", () => {
		expect(parseQuery("", SKIN_LIST).sort).toEqual({ key: "uploaded", dir: "desc" });
	});

	it("PLAYER_LIST and DEVICE_LIST default to name ascending", () => {
		expect(parseQuery("", PLAYER_LIST).sort).toEqual({ key: "name", dir: "asc" });
		expect(parseQuery("", DEVICE_LIST).sort).toEqual({ key: "name", dir: "asc" });
	});
});

describe("PLAYER_SKIN_LIST", () => {
	it("custom compares by server order", () => {
		const s = (order: number) => ({ order }) as PlayerSkin;
		const custom = PLAYER_SKIN_LIST.sorts.find((x) => x.key === "custom")!;
		expect([s(2), s(0), s(1)].sort(custom.compare).map((x) => x.order)).toEqual([0, 1, 2]);
	});

	it("keeps the skin filters", () => {
		expect(PLAYER_SKIN_LIST.fields.map((f) => f.key)).toEqual(SKIN_LIST.fields.map((f) => f.key));
	});
});

describe("PLAYER_LIST", () => {
	it("still finds a player by an old username", () => {
		const list = [player({ name: "Rafis", previous_usernames: ["oldnick"] }), player({})];
		const r = applyQuery(list, parseQuery("oldnick", PLAYER_LIST), PLAYER_LIST, undefined);
		expect(r.map((p) => p.name)).toEqual(["Rafis"]);
	});

	it("filters by tag and updated date (falling back to creation)", () => {
		const list = [
			player({ name: "a", tags: ["Mania"], _creationTime: new Date(2026, 9, 5).getTime() }),
			player({ name: "b", updated_at: new Date(2025, 0, 1).getTime() })
		];
		const q = (text: string) =>
			applyQuery(list, parseQuery(text, PLAYER_LIST), PLAYER_LIST, undefined).map((p) => p.name);
		expect(q("tag:mania")).toEqual(["a"]);
		expect(q("updated:2026-10")).toEqual(["a"]);
	});

	it("links to the player page and says which old name matched", () => {
		const p = player({ name: "Rafis", osu_id: 42, previous_usernames: ["OldNick"] });
		expect(PLAYER_LIST.href!(p)).toBe("/player/42");
		expect(PLAYER_LIST.caption!(p, "oldn")).toBe("aka OldNick");
		expect(PLAYER_LIST.caption!(p, "raf")).toBeUndefined();
		expect(PLAYER_LIST.caption!(p, "oldnik")).toBe("aka OldNick");
		expect(PLAYER_LIST.caption!(p, "")).toBeUndefined();
	});
});

describe("SKIN_LIST", () => {
	it("filters by downloads and author, sorts downloads most first", () => {
		const list = [
			skin({ name: "a", download_count: 5, author: "WhiteCat" }),
			skin({ name: "b", download_count: 50 }),
			skin({ name: "c", download_count: 500 })
		];
		const q = (text: string) =>
			applyQuery(list, parseQuery(text, SKIN_LIST), SKIN_LIST, undefined).map((s) => s.name);
		expect(q("downloads:>10 sort:downloads")).toEqual(["c", "b"]);
		expect(q("author:white")).toEqual(["a"]);
	});

	it("links to the skin page", () => {
		expect(SKIN_LIST.href!(skin({ _id: "abc" as Doc<"skins">["_id"] }))).toBe("/skins/abc");
	});
});

describe("DEVICE_LIST", () => {
	it("filters by type", () => {
		const list = [
			{ name: "Wacom", type: "tablet" },
			{ name: "G Pro", type: "mouse" }
		] as unknown as Doc<"devices">[];
		const r = applyQuery(list, parseQuery("type:mouse", DEVICE_LIST), DEVICE_LIST, undefined);
		expect(r.map((d) => d.name)).toEqual(["G Pro"]);
	});
});
