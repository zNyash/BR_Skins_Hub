import { describe, expect, it } from "vitest";
import { checkFix, pushHistory } from "./translations";

describe("pushHistory", () => {
	it("keeps the newest 10, newest first", () => {
		let history: { text: string; by: number; at: number }[] = [];
		for (let i = 1; i <= 12; i++) history = pushHistory(history, { text: `v${i}`, by: 1, at: i });
		expect(history).toHaveLength(10);
		expect(history[0].text).toBe("v12");
		expect(history.at(-1)?.text).toBe("v3");
	});
});

describe("checkFix", () => {
	it("rejects an empty or whitespace fix", () => {
		expect(checkFix("Hi {name}", "  ")).toBe("errors.translation_empty");
		expect(checkFix("Hi", "")).toBe("errors.translation_empty");
	});

	it("rejects a fix whose placeholders differ from the English", () => {
		expect(checkFix("Hi {name}", "Oi")).toBe("errors.translation_placeholders");
		expect(checkFix("Hi", "Oi {name}")).toBe("errors.translation_placeholders");
	});

	it("accepts a fix with the same placeholders", () => {
		expect(checkFix("Hi {name}", "Oi {name}")).toBeNull();
		expect(checkFix("{a} and {b}", "{b} e {a}")).toBeNull();
	});
});
