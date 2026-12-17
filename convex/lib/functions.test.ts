import { describe, expect, it } from "vitest";
import { ConvexError } from "convex/values";
import { fail, secretsMatch } from "./functions";

describe("fail", () => {
	function thrown(fn: () => void): unknown {
		try {
			fn();
		} catch (e) {
			return e;
		}
		throw new Error("expected fail to throw");
	}

	it("throws a ConvexError carrying the status and the dictionary key", () => {
		const e = thrown(() => fail(404, "errors.skin.not_found"));
		expect(e).toBeInstanceOf(ConvexError);
		expect((e as ConvexError<unknown>).data).toEqual({ status: 404, key: "errors.skin.not_found" });
	});
});

describe("secretsMatch", () => {
	it("is false when one is a prefix of the other", () => {
		expect(secretsMatch("s3c", "s3cret")).toBe(false);
		expect(secretsMatch("s3cret", "s3c")).toBe(false);
	});

	it("is false for an empty expected secret", () => {
		expect(secretsMatch("", "")).toBe(false);
	});
});
