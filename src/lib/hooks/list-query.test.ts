import { describe, expect, it } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { PlayerSkin } from "$lib/types";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import { suggest } from "$lib/search/suggest";
import {
	DEVICE_LIST,
	PLAYER_LIST,
	PLAYER_SKIN_LIST,
	PUBLIC_PLAYER_LIST,
	PUBLIC_SKIN_LIST,
	SKIN_LIST
} from "./list-query.svelte";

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

	it("sorts skins by how many players use them", () => {
		const list = [
			{ ...skin({ name: "x" }), players: [1] },
			{ ...skin({ name: "y" }), players: [1, 2, 3] },
			{ ...skin({ name: "z" }) }
		];
		expect(
			names(
				applyQuery(list, parseQuery("sort:players", PUBLIC_SKIN_LIST), PUBLIC_SKIN_LIST, undefined)
			)
		).toEqual(["y", "x", "z"]);
	});
});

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

	it("links to the player page", () => {
		expect(PLAYER_LIST.href!(player({ osu_id: 42 }))).toBe("/player/42");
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

describe("has: cards explain themselves", () => {
	it("say what each thing means and which kinds exist", () => {
		const has = (text: string) =>
			suggest(text, text.length, PLAYER_LIST, []).map((c) =>
				c.kind === "card" ? c.description : ""
			);
		const [setup, links, bio] = has("has:");
		expect(setup).toMatch(/:mouse/);
		expect(links).toMatch(/:twitch/);
		expect(bio).toBeTruthy();
		expect(has("has:setup:")).toContain("Filled the mouse card");
		expect(has("has:links:")).toContain("Links to twitch");
		const [players] = suggest("has:", 4, PUBLIC_SKIN_LIST, []).map((c) =>
			c.kind === "card" ? c.description : ""
		);
		expect(players).toMatch(/\(3\)/);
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

	it("finds skins by author in plain text", () => {
		const list = [skin({ name: "a", author: "cosuichi" }), skin({ name: "b" })];
		const r = applyQuery(list, parseQuery("cosuichi", SKIN_LIST), SKIN_LIST, undefined);
		expect(r.map((s) => s.name)).toEqual(["a"]);
	});

	it("PUBLIC_SKIN_LIST counts players with has:", () => {
		const p = { osu_id: 1, name: "x" };
		const list = [
			{ ...skin({ name: "three" }), players: [p, p, p] },
			{ ...skin({ name: "one" }), players: [p] },
			{ ...skin({ name: "none" }), players: [] }
		];
		const q = (text: string) =>
			applyQuery(list, parseQuery(text, PUBLIC_SKIN_LIST), PUBLIC_SKIN_LIST, undefined).map(
				(s) => s.name
			);
		expect(q("has:players(3)")).toEqual(["three"]);
		expect(q("-has:players")).toEqual(["none"]);
	});

	it("profile skins offer no has:", () => {
		expect(PLAYER_SKIN_LIST.fields.some((f) => f.key === "has")).toBe(false);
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
