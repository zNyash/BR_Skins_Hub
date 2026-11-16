import { describe, expect, it } from "vitest";
import { modKey } from "./platform";

describe("modKey", () => {
	it("is ⌘ on a Mac, from either API", () => {
		expect(modKey({ platform: "MacIntel" })).toBe("⌘");
		expect(modKey({ userAgentData: { platform: "macOS" }, platform: "" })).toBe("⌘");
	});

	it("is Ctrl elsewhere and on the server", () => {
		expect(modKey({ platform: "Win32", userAgentData: { platform: "Windows" } })).toBe("Ctrl");
		expect(modKey({ platform: "Linux x86_64" })).toBe("Ctrl");
		expect(modKey()).toBe("Ctrl");
	});
});
