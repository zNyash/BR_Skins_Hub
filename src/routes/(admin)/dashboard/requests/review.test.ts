import { describe, expect, it } from "vitest";
import { english } from "$lib/i18n/english";
import { declineReasonFor, duplicateOf, fieldChoice } from "./review";

describe("fieldChoice", () => {
	it("offers both values when they differ", () => {
		expect(fieldChoice("Rafis", "rafis ")).toEqual({
			kind: "choose",
			player: "Rafis",
			file: "rafis",
			picked: "file"
		});
	});
});

describe("duplicateOf", () => {
	const skins = [
		{ _id: "s1", name: "blue sky" },
		{ _id: "s2", name: "Other" }
	];

	it("finds a live skin whose name matches, ignoring case and spacing", () => {
		expect(duplicateOf(["Blue  Sky"], skins)).toEqual(skins[0]);
		expect(duplicateOf(["nope", " OTHER "], skins)).toEqual(skins[1]);
	});
});

describe("declineReasonFor", () => {
	it("names the matching skin", () => {
		expect(declineReasonFor({ name: "X" }, english)).toContain("X");
	});
});
