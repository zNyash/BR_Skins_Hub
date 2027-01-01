import { describe, expect, it } from "vitest";
import { normalizeSkinName } from "./skinRequests";

describe("normalizeSkinName", () => {
	it("ignores case, extra spaces and edges", () => {
		expect(normalizeSkinName("  Rafis  Blue ")).toBe(normalizeSkinName("rafis blue"));
	});
});
