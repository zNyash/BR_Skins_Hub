import { describe, expect, it } from "vitest";
import { isLive, isPublic, live } from "./live";

describe("live", () => {
	it("drops deleted docs and keeps the rest in order", () => {
		const docs = [{ n: 1 }, { n: 2, deleted_at: 5 }, { n: 3 }];
		expect(live(docs).map((d) => d.n)).toEqual([1, 3]);
	});

	it("treats null and deleted docs as gone", () => {
		expect(isLive(null)).toBe(false);
		expect(isLive({ deleted_at: 1 })).toBe(false);
		expect(isLive({})).toBe(true);
	});
});

describe("isPublic", () => {
	it("hides deleted and disabled players, keeps the rest", () => {
		expect(isPublic(null)).toBe(false);
		expect(isPublic({ deleted_at: 1 })).toBe(false);
		expect(isPublic({ disabled_at: 1 })).toBe(false);
		expect(isPublic({})).toBe(true);
	});
});
