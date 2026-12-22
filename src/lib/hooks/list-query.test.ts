import { describe, expect, it } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { PlayerSkin, Skin } from "$lib/types";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import { suggest } from "$lib/search/suggest";
import { PLAYER_LIST, PLAYER_SKIN_LIST, PUBLIC_PLAYER_LIST, SKIN_LIST } from "./list-query.svelte";

const player = (over: Partial<Doc<"players">>) =>
	({ _id: "p", _creationTime: 0, name: "p", osu_id: 1, ...over }) as Doc<"players">;
const skin = (over: Partial<Skin>) =>
	({
		_id: "s",
		_creationTime: 0,
		name: "s",
		sources: [{ url: "" }],
		download_count: 0,
		preview_images: [],
		...over
	}) as Skin;

describe("badge filter", () => {
	it("finds players by badge, with ids written kebab-style", () => {
		const list = [
			player({ name: "a", badges: [{ id: "bug_hunter" }] }),
			player({ name: "b", badges: [{ id: "supporter", tier: 2 }] }),
			player({ name: "c" })
		];
		const by = (text: string) =>
			applyQuery(list, parseQuery(text, PLAYER_LIST), PLAYER_LIST, undefined).map((p) => p.name);
		expect(by("badge:bug-hunter")).toEqual(["a"]);
		expect(by("-badge:supporter")).toEqual(["a", "c"]);
	});
});

describe("count sorts", () => {
	const names = <T extends { name: string }>(r: T[]) => r.map((x) => x.name);

	it("sorts players by views and by skins, most first", () => {
		const list = [
			{ ...player({ name: "a", views: 5 }), skin_count: 1 },
			{ ...player({ name: "b" }), skin_count: 7 },
			{ ...player({ name: "c", views: 9 }), skin_count: 3 }
		];
		const by = (text: string) =>
			names(applyQuery(list, parseQuery(text, PUBLIC_PLAYER_LIST), PUBLIC_PLAYER_LIST, undefined));
		expect(by("sort:views")).toEqual(["c", "a", "b"]);
		expect(by("sort:skins")).toEqual(["b", "c", "a"]);
		expect(by("sort:skins-asc")).toEqual(["a", "c", "b"]);
	});
});

describe("PLAYER_SKIN_LIST", () => {
	it("custom compares by server order", () => {
		const s = (order: number) => ({ order }) as PlayerSkin;
		const custom = PLAYER_SKIN_LIST.sorts.find((x) => x.key === "custom")!;
		expect([s(2), s(0), s(1)].sort(custom.compare).map((x) => x.order)).toEqual([0, 1, 2]);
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

	it("filters by has: setup, links and bio", () => {
		const list = [
			player({
				name: "a",
				setup: { mouse: { model: "G Pro" }, in_game: { sensitivity: 1 } },
				links: [{ type: "twitch", value: "a" }],
				bio: "hi"
			} as Partial<Doc<"players">>),
			player({ name: "b", bio: "" })
		];
		const q = (text: string) =>
			applyQuery(list, parseQuery(text, PLAYER_LIST), PLAYER_LIST, undefined).map((p) => p.name);
		expect(q("has:setup")).toEqual(["a"]);
		expect(q("has:setup:mouse")).toEqual(["a"]);
		expect(q("has:setup:in-game")).toEqual(["a"]);
		expect(q("has:setup:keyboard")).toEqual([]);
		expect(q("has:links:twitch has:bio")).toEqual(["a"]);
		expect(q("!has:setup")).toEqual(["b"]);
	});

	it("has:setup:full needs every card, with a tablet or a mouse as the input", () => {
		const rest = { keyboard: { model: "K" }, monitor: { model: "M" }, in_game: { sensitivity: 1 } };
		const list = [
			player({ name: "tablet", setup: { ...rest, pc: { cpu: "x" }, tablet: { model: "T" } } }),
			player({ name: "mouse", setup: { ...rest, pc: { cpu: "x" }, mouse: { model: "G" } } }),
			player({ name: "no-pc", setup: { ...rest, mouse: { model: "G" } } }),
			player({ name: "no-input", setup: { ...rest, pc: { cpu: "x" } } })
		] as Doc<"players">[];
		const q = (text: string) =>
			applyQuery(list, parseQuery(text, PLAYER_LIST), PLAYER_LIST, undefined).map((p) => p.name);
		expect(q("has:setup:full")).toEqual(["mouse", "tablet"]);
		expect(q("!has:setup:full")).toEqual(["no-input", "no-pc"]);
		const kinds = suggest("has:setup:", 10, PLAYER_LIST, []).map((c) => c.label);
		expect(kinds).toContain("full");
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
		expect(q("downloads:over(10) sort:downloads")).toEqual(["c", "b"]);
		expect(q("author:white")).toEqual(["a"]);
	});
});

describe("PLAYER_LIST caption", () => {
	const t = ((_key: string, params?: { name?: string }) => params?.name ?? _key) as never;
	const p = player({ name: "newname", previous_usernames: ["oldname"] });
	const caption = (text: string) => PLAYER_LIST.caption?.(p, text, t);

	it("shows the old username that matched", () => {
		expect(caption("oldn")).toBe("oldname");
	});

	it("shows nothing when the current name matches or only the middle of a word does", () => {
		expect(caption("newn")).toBeUndefined();
		expect(caption("dname")).toBeUndefined();
	});
});
