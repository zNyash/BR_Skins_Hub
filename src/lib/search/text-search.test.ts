import { describe, expect, it } from "vitest";
import { bestMatch, searchText } from "./text-search";

const skins = [
	{ name: "Rafis Hirata", author: "Rafis", tags: [] },
	{ name: "Rafis but SZ", tags: [] },
	{ name: "Rafis but SZ", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT", tags: [] },
	{ name: "Rafis 2018-03-26 HDDT (vitorskull edit)", author: "DDK RPK + vitorskull", tags: [] },
	{ name: "Aristia(VitorSkull Edit)2.1", tags: ["std"] },
	{ name: "suika13", author: "risui", tags: [] },
	{ name: "zdrafis", tags: [] },
	{ name: "Cookiezi 22", author: "Seouless + Various Artists", tags: [] },
	{ name: "- Seoul v11 (hirata edit)", author: "Seouless + hirata", tags: [] },
	{ name: "skin hd", tags: [] },
	{ name: "João Blue", tags: undefined }
];
const KEYS = ["name", "author", "tags"];
const found = (q: string) => searchText(skins, q, KEYS).map((s) => s.name);

describe("searchText", () => {
	it("rafis finds only skins with a word starting with rafis", () => {
		const hits = found("rafis");
		expect(hits).toHaveLength(5);
		expect(hits.filter((n) => n === "Rafis but SZ")).toHaveLength(2);
		expect(hits).not.toContain("suika13");
		expect(hits).not.toContain("zdrafis");
	});

	it("a word in the middle of a word doesn't match", () => {
		expect(found("aris")).toEqual(["Aristia(VitorSkull Edit)2.1"]);
	});

	it("every word must match", () => {
		expect(found("vitor edit").sort()).toEqual([
			"Aristia(VitorSkull Edit)2.1",
			"Rafis 2018-03-26 HDDT (vitorskull edit)"
		]);
		expect(found("rafis hddt")).toHaveLength(2);
	});

	it("words of 5+ letters forgive one typo", () => {
		expect(found("raffis")).toHaveLength(5);
	});

	it("short words must match exactly", () => {
		expect(found("hd")).toHaveLength(3);
		expect(found("hdx")).toEqual([]);
	});

	it("accents and case are ignored", () => {
		expect(found("JOAO")).toEqual(["João Blue"]);
	});

	it("the name counts most", () => {
		expect(found("seoul")[0]).toBe("- Seoul v11 (hirata edit)");
	});

	it("decomposed accents don't split a word", () => {
		const decomposed = [{ name: "Joa\u0303o Edit" }];
		expect(searchText(decomposed, "joao edit", ["name"])).toHaveLength(1);
		expect(found("Joa\u0303o")).toEqual(["João Blue"]);
	});

	it("no words means the list as it is", () => {
		const all = skins.map((s) => s.name);
		expect(found("-")).toEqual(all);
		expect(found("")).toEqual(all);
	});

	it("numbers and nested arrays are read", () => {
		expect(searchText([{ name: "a", osu_id: 12345 }], "123", ["name", "osu_id"])).toHaveLength(1);
		const withPlayers = [
			{ name: "skin", players: [{ name: "logemi", previous_usernames: ["oldie"] }] }
		];
		expect(
			searchText(withPlayers, "oldie", ["name", "players.name", "players.previous_usernames"])
		).toHaveLength(1);
	});
});

describe("bestMatch", () => {
	it("finds the candidate that matches", () => {
		expect(bestMatch(["newname", "oldname"], "oldn")).toBe(1);
		expect(bestMatch(["newname", "oldname"], "zzz")).toBe(-1);
	});

	it("ties go to the first candidate", () => {
		expect(bestMatch(["Rafis", "rafis old"], "rafis")).toBe(0);
	});
});
