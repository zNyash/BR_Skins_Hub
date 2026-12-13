import { describe, expect, it } from "vitest";
import { findOsuId } from "./team";

const players = [
	{ name: "NYASH", osu_id: 1, previous_usernames: ["Nyash_"] },
	{ name: "Hylu", osu_id: 2 }
];

describe("findOsuId", () => {
	it("takes a typed id as is", () => {
		expect(findOsuId(" 12976255 ", players)).toBe(12976255);
	});

	it("finds a player by current or old name, ignoring case", () => {
		expect(findOsuId("hylu", players)).toBe(2);
		expect(findOsuId("nyash_", players)).toBe(1);
	});

	it("gives null for an unknown name", () => {
		expect(findOsuId("nobody", players)).toBeNull();
	});
});
