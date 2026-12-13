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

	it("carries the key's params", () => {
		const e = thrown(() => fail(409, "errors.device.duplicate_mouse", { name: "G Pro" }));
		expect((e as ConvexError<unknown>).data).toEqual({
			status: 409,
			key: "errors.device.duplicate_mouse",
			params: { name: "G Pro" }
		});
	});
});

describe("secretsMatch", () => {
	it("is true only for the same string", () => {
		expect(secretsMatch("s3cret", "s3cret")).toBe(true);
		expect(secretsMatch("s3cret", "s3creT")).toBe(false);
	});

	it("is false when one is a prefix of the other", () => {
		expect(secretsMatch("s3c", "s3cret")).toBe(false);
		expect(secretsMatch("s3cret", "s3c")).toBe(false);
	});

	it("is false for an empty expected secret", () => {
		expect(secretsMatch("", "")).toBe(false);
	});
});
