import { describe, expect, it } from "vitest";
import { safeHttpUrl } from "./links";

describe("safeHttpUrl", () => {
	it("keeps http(s) links as typed, trimmed", () => {
		expect(safeHttpUrl("  https://a.b  ")).toBe("https://a.b");
		expect(safeHttpUrl("http://a.b/x?y=[1]")).toBe("http://a.b/x?y=[1]");
	});

	it("refuses other schemes and broken links", () => {
		expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
		expect(safeHttpUrl("data:text/html,x")).toBeNull();
		expect(safeHttpUrl("//a.b")).toBeNull();
		expect(safeHttpUrl("https://")).toBeNull();
		expect(safeHttpUrl("https://a.b/x y")).toBeNull();
	});
});
