import { describe, expect, it } from "vitest";
import { formatBytes } from "./bytes";

describe("formatBytes", () => {
	it("shows KB under a megabyte, never 0", () => {
		expect(formatBytes(840_000)).toBe("840 KB");
		expect(formatBytes(12)).toBe("1 KB");
	});

	it("shows MB with one decimal, whole from 100 MB", () => {
		expect(formatBytes(12_400_000)).toBe("12.4 MB");
		expect(formatBytes(153_000_000)).toBe("153 MB");
	});
});
