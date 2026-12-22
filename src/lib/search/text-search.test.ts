import { describe, expect, it } from "vitest";
import { bestMatch, searchText } from "./text-search";

// Real skin names from prod.
const skins = [
	{ name: "Rafis Hirata", author: "Rafis", tags: [] },
	{ name: "Rafis but SZ", author: "NoSin", tags: [] },
	{ name: "Rafis but SZ", author: "shiroude", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT (vitorskull edit)", author: "DDK RPK + vitorskull", tags: [] },
	{ name: "Aristia(VitorSkull Edit)2.1", tags: ["std"] },
	{ name: "suika13", author: "risui", tags: [] },
	{ name: "zdrafis", tags: [] },
	{ name: "skin hd", tags: [] },
	{ name: "João Blue" }
];
const KEYS = ["name", "author", "tags"];

/** Names of the matching skins, in alphabetical order, for tests about what matches rather than the order. */
const matched = (query: string) =>
	searchText(skins, query, KEYS)
		.map((s) => s.name)
		.toSorted();

const RAFIS = [
	"Rafis 2018-03-26 HDDT",
	"Rafis 2018-03-26 HDDT (vitorskull edit)",
	"Rafis Hirata",
	"Rafis but SZ",
	"Rafis but SZ"
];

describe("searchText", () => {
	it("finds the skins with a word starting with what you typed", () => {
		expect(matched("rafis")).toEqual(RAFIS);
	});

	it("doesn't match the middle of a word", () => {
		expect(matched("aris")).toEqual(["Aristia(VitorSkull Edit)2.1"]);
	});

	it("needs every word to match", () => {
		expect(matched("vitor edit")).toEqual([
			"Aristia(VitorSkull Edit)2.1",
			"Rafis 2018-03-26 HDDT (vitorskull edit)"
		]);
		expect(matched("rafis hddt")).toEqual([
			"Rafis 2018-03-26 HDDT",
			"Rafis 2018-03-26 HDDT (vitorskull edit)"
		]);
	});

	it("forgives one typo in words of 5 letters or more", () => {
		expect(matched("raffis")).toEqual(RAFIS);
	});

	it("needs words under 5 letters spelled right", () => {
		expect(matched("hd")).toEqual([
			"Rafis 2018-03-26 HDDT",
			"Rafis 2018-03-26 HDDT (vitorskull edit)",
			"skin hd"
		]);
		expect(matched("hdx")).toEqual([]);
	});

	it("ignores accents and case", () => {
		expect(matched("JOAO")).toEqual(["João Blue"]);
	});

	it("reads an accent stored as a separate mark as part of the word", () => {
		const separateMark = "João".normalize("NFD");
		expect(matched(separateMark)).toEqual(["João Blue"]);
		expect(searchText([{ name: `${separateMark} Edit` }], "joao edit", ["name"])).toHaveLength(1);
	});

	it("puts a match in the name above one in the author", () => {
		const items = [
			{ name: "Cookiezi 22", author: "Seoul" },
			{ name: "Seoul v11", author: "hirata" }
		];
		const names = searchText(items, "seoul", ["name", "author"]).map((s) => s.name);
		expect(names).toEqual(["Seoul v11", "Cookiezi 22"]);
	});

	it("returns the list as it is when the query has no words", () => {
		expect(searchText(skins, "", KEYS)).toEqual(skins);
		expect(searchText(skins, "-", KEYS)).toEqual(skins);
	});

	it("reads numbers", () => {
		const players = [{ name: "NYASH", osu_id: 12976255 }];
		expect(searchText(players, "1297", ["name", "osu_id"])).toEqual(players);
	});

	it("reads dot paths through arrays", () => {
		const items = [{ name: "skin", players: [{ name: "logemi", previous_usernames: ["oldie"] }] }];
		const keys = ["name", "players.name", "players.previous_usernames"];
		expect(searchText(items, "logemi", keys)).toEqual(items);
		expect(searchText(items, "oldie", keys)).toEqual(items);
	});
});

describe("bestMatch", () => {
	it("gives the index of the matching name", () => {
		expect(bestMatch(["newname", "oldname"], "oldn")).toBe(1);
	});

	it("gives -1 when nothing matches", () => {
		expect(bestMatch(["newname", "oldname"], "zzz")).toBe(-1);
	});

	it("picks the first name on a tie", () => {
		expect(bestMatch(["rafis", "rafis"], "rafis")).toBe(0);
	});
});
