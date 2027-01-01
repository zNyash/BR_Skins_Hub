import { describe, expect, it } from "vitest";
import { changedFields } from "./activity";

describe("changedFields", () => {
	it("names only what differs", () => {
		expect(changedFields({ b: "x", c: [1] }, { a: "", b: "y", c: [1] })).toEqual(["b"]);
	});

	it("skips what the save left out", () => {
		expect(changedFields({ a: "x" }, { a: undefined })).toEqual([]);
	});

	it("sees null as clearing a value, and as nothing when there was none", () => {
		expect(changedFields({ hue: 200 }, { hue: null })).toEqual(["hue"]);
		expect(changedFields({}, { hue: null })).toEqual([]);
	});
});
