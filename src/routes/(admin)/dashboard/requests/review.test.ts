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

	it("is one plain field when the values match after trimming", () => {
		expect(fieldChoice("A", "A ")).toEqual({ kind: "same", value: "A" });
	});

	it("is the one value there is when the other is missing", () => {
		expect(fieldChoice("A", null)).toEqual({ kind: "same", value: "A" });
		expect(fieldChoice(undefined, "B")).toEqual({ kind: "same", value: "B" });
		expect(fieldChoice(undefined, undefined)).toEqual({ kind: "same", value: "" });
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

	it("is null with no names or no match", () => {
		expect(duplicateOf([null, "x"], [])).toBeNull();
		expect(duplicateOf([undefined, ""], skins)).toBeNull();
	});
});

describe("declineReasonFor", () => {
	it("names the matching skin", () => {
		expect(declineReasonFor({ name: "X" }, english)).toContain("X");
	});

	it("is empty with no match", () => {
		expect(declineReasonFor(null, english)).toBe("");
	});
});
