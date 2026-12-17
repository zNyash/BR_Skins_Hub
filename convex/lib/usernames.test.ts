import { describe, expect, it } from "vitest";
import { mergeUsernames } from "./usernames";

describe("mergeUsernames", () => {
	it("never removes names that disappeared from osu!", () => {
		expect(mergeUsernames(["a", "b", "c"], ["c"])).toEqual(["a", "b", "c"]);
	});

	it("does not add duplicates, even if osu! sends the same name twice", () => {
		expect(mergeUsernames([], ["x", "x", "y"])).toEqual(["x", "y"]);
	});
});
