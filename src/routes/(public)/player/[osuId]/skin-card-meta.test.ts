import { describe, expect, it } from "vitest";
import { othersTitle, skinMeta, viewsLabel } from "./skin-card-meta";

const JUL_2026 = new Date(2026, 6, 15).getTime();
const JAN_2025 = new Date(2025, 0, 10).getTime();

describe("skinMeta", () => {
	it("shows the author and the month it last changed", () => {
		expect(skinMeta({ author: "nyash", updated_at: JUL_2026, _creationTime: JAN_2025 })).toBe(
			"nyash · Jul 2026"
		);
	});

	it("falls back to the creation month, and to no author", () => {
		expect(skinMeta({ _creationTime: JUL_2026 })).toBe("Jul 2026");
	});

	it("names the other players in the tooltip", () => {
		expect(othersTitle(["a", "b"])).toBe("Also used by a, b");
	});
});

describe("viewsLabel", () => {
	it("counts profile views, or nothing at zero", () => {
		expect(viewsLabel(1234)).toBe("1,234 profile views");
		expect(viewsLabel(1)).toBe("1 profile view");
		expect(viewsLabel(0)).toBeNull();
		expect(viewsLabel(undefined)).toBeNull();
	});
});
