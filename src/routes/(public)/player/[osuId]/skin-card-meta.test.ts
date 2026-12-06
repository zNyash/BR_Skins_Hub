import { describe, expect, it } from "vitest";
import { viewsLabel } from "./skin-card-meta";

describe("viewsLabel", () => {
	it("counts profile views, or nothing at zero", () => {
		expect(viewsLabel(1234)).toBe("1,234 profile views");
		expect(viewsLabel(1)).toBe("1 profile view");
		expect(viewsLabel(0)).toBeNull();
		expect(viewsLabel(undefined)).toBeNull();
	});
});
