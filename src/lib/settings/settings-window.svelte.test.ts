import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { mergeDictionary } from "$lib/i18n/core";
import { createUnsavedGuard, type UnsavedGuard } from "$lib/unsaved/guard.svelte";
import type { SettingsSection } from "./settings-url";
import { fakePage } from "./__tests__/fake-page.svelte";
import SettingsWindow from "./settings-window.svelte";

const mocks = vi.hoisted(() => ({
	request: vi.fn(),
	goto: vi.fn(),
	replaceState: vi.fn(),
	pageGuard: null as unknown
}));

vi.mock("$app/state", async () => ({
	page: (await import("./__tests__/fake-page.svelte")).fakePage
}));
vi.mock("$app/navigation", async (original) => ({
	...(await original<typeof import("$app/navigation")>()),
	goto: mocks.goto,
	replaceState: mocks.replaceState,
	pushState: vi.fn(),
	invalidate: vi.fn()
}));
vi.mock("$lib/api", async (original) => ({
	...(await original<typeof import("$lib/api")>()),
	request: mocks.request
}));
vi.mock("$lib/unsaved/context.svelte", async (original) => ({
	...(await original<typeof import("$lib/unsaved/context.svelte")>()),
	pageGuard: () => mocks.pageGuard
}));

const player = { user: { osu_id: 1, player_id: "p1", username: "me" } };
const noPage = { user: { osu_id: 1, player_id: null, username: "me" } };
const links = {
	name: "me",
	links: [{ type: "custom", value: "https://example.com" }]
};

function signIn(data: typeof player | typeof noPage) {
	fakePage.data = { locale: "en", dict: mergeDictionary("en", []), ...data };
}

beforeEach(async () => {
	await page.viewport(1280, 800);
	mocks.request.mockReset().mockResolvedValue(links);
	mocks.goto.mockReset();
	mocks.replaceState.mockReset();
	mocks.pageGuard = null;
	signIn(player);
});

function openOn(section: SettingsSection) {
	fakePage.state = { settings: section };
	render(SettingsWindow);
}

const goButton = () => page.getByRole("button", { name: "Edit on my page" });

function dirtyGuard(): UnsavedGuard {
	const guard = createUnsavedGuard({ tabSwitchKeepsDrafts: false });
	guard.add({ isDirty: () => true, reset: () => {}, save: async () => {} });
	return guard;
}

describe("settings window away from your profile", () => {
	it("sends you to your page for colors", async () => {
		openOn("colors");
		await expect
			.element(page.getByText("Colors are edited on your page, so you can see them change."))
			.toBeVisible();
		expect(page.getByRole("slider").elements()).toHaveLength(0);
		await goButton().click();
		expect(mocks.goto).toHaveBeenCalledWith("/player/1?settings=colors", {
			replaceState: false
		});
	});

	it("shows the edits underneath before leaving", async () => {
		const underneath = dirtyGuard();
		mocks.pageGuard = underneath;
		openOn("colors");
		await goButton().click();
		expect(mocks.goto).not.toHaveBeenCalled();
		expect(mocks.replaceState).toHaveBeenCalled();
		// The shake waits until the window is gone and the page's bar shows.
		expect(underneath.shakes).toBe(0);
		fakePage.state = { settings: null };
		await expect.poll(() => underneath.shakes).toBe(1);
	});

	it("shows placeholders, then your links", async () => {
		let answer: (value: unknown) => void = () => {};
		mocks.request.mockReturnValue(new Promise((resolve) => (answer = resolve)));
		openOn("links");
		await expect.poll(() => document.querySelector("[data-own-page-placeholder]")).not.toBeNull();
		answer(links);
		await expect.element(page.getByRole("textbox")).toHaveValue("https://example.com");
		expect(mocks.request).toHaveBeenCalledWith("/api/me/page");
	});

	it("loads the links again after a failure", async () => {
		mocks.request.mockRejectedValueOnce(new Error("offline"));
		openOn("links");
		await page.getByRole("button", { name: "Try again" }).click();
		await expect.element(page.getByRole("textbox")).toHaveValue("https://example.com");
	});

	it("shows only what an account without a page can use", async () => {
		signIn(noPage);
		openOn("appearance");
		const sidebar = page.getByRole("navigation", { name: "Settings" });
		await expect.element(sidebar).toBeVisible();
		expect(
			[...sidebar.element().querySelectorAll("button")].map((b) => b.textContent?.trim())
		).toEqual(["Appearance", "Sessions"]);
		expect(page.getByRole("switch").elements()).toHaveLength(0);
	});
});
