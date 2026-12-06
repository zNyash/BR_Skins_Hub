import { describe, expect, it } from "vitest";
import { formatDay, timeAgo } from "./dates";

describe("formatDay", () => {
	it("writes the short month, its number, the day and the year", () => {
		expect(formatDay(new Date(2026, 6, 18, 6, 49).getTime())).toBe("Jul (7) 18, 2026");
	});

	it("doesn't pad single digits", () => {
		expect(formatDay(new Date(2026, 0, 5).getTime())).toBe("Jan (1) 5, 2026");
	});
});

describe("timeAgo", () => {
	const now = new Date(2026, 10, 15, 12).getTime();
	const ago = (seconds: number) => timeAgo(now - seconds * 1000, now);

	it("says just now under a minute", () => {
		expect(ago(30)).toBe("just now");
	});

	it("uses the largest whole unit", () => {
		expect(ago(5 * 60)).toBe("5 minutes ago");
		expect(ago(3 * 3600)).toBe("3 hours ago");
		expect(ago(24 * 3600)).toBe("yesterday");
		expect(ago(3 * 24 * 3600)).toBe("3 days ago");
		expect(ago(14 * 24 * 3600)).toBe("2 weeks ago");
		expect(ago(4 * 30 * 24 * 3600)).toBe("4 months ago");
		expect(ago(2 * 365 * 24 * 3600)).toBe("2 years ago");
	});

	it("rounds down", () => {
		expect(ago(364 * 24 * 3600)).toBe("12 months ago");
		expect(ago(59 * 60)).toBe("59 minutes ago");
	});

	it("handles the future", () => {
		expect(timeAgo(now + 2 * 24 * 3600 * 1000, now)).toBe("in 2 days");
	});
});
