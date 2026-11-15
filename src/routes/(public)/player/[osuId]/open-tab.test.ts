import { describe, expect, it, vi } from "vitest";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));
vi.mock("$app/state", () => ({ page: {} }));

import { tabHref } from "./open-tab";

describe("tabHref", () => {
	const url = new URL("http://x/player/1?tab=skins&q=foo#top");

	it("keeps ?q= and the hash when only the tab changes", () => {
		expect(tabHref(url, "setup")).toBe("/player/1?tab=setup&q=foo#top");
	});

	it("takes the current query over a stale ?q=", () => {
		expect(tabHref(url, "about", "bar")).toBe("/player/1?tab=about&q=bar#top");
		expect(tabHref(url, "about", "")).toBe("/player/1?tab=about#top");
	});
});
