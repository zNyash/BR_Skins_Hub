import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { LucideIcon, seedLucide } from "./index";

describe("LucideIcon", () => {
	it("draws a seeded icon straight away", () => {
		seedLucide({ "test-dot": { body: '<circle cx="12" cy="12" r="2"/>', width: 24, height: 24 } });
		const { container } = render(LucideIcon, { name: "test-dot" });
		expect(container.querySelector("svg circle")).not.toBeNull();
	});

	it("loads the set for an icon the page didn't seed", async () => {
		const { container } = render(LucideIcon, { name: "hammer" });
		expect(container.querySelector("svg")).toBeNull();
		await expect.poll(() => container.querySelector("svg path")).not.toBeNull();
	});
});
