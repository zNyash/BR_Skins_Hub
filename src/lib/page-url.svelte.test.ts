import { beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";

// The router isn't running in a component test: stand in for it with the History API.
const nav = vi.hoisted(() => ({
	before: [] as ((nav: { type: string }) => void)[],
	after: [] as (() => void)[]
}));
vi.mock("$app/navigation", () => ({
	beforeNavigate: (fn: (nav: { type: string }) => void) => void nav.before.push(fn),
	afterNavigate: (fn: () => void) => void nav.after.push(fn),
	replaceState: (url: URL | string) => window.history.replaceState({}, "", url),
	goto: vi.fn()
}));
vi.mock("$app/state", () => ({
	page: {
		// Like SvelteKit after going back: its own copy of the URL, without a shallow-written q.
		get url() {
			return new URL(window.location.origin + window.location.pathname);
		},
		state: {}
	}
}));

import Harness from "./__tests__/page-url-harness.svelte";
import { onlyTabChanged, sameTab, tabHref } from "./page-url.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("page-url", () => {
	beforeEach(() => {
		nav.before.length = 0;
		nav.after.length = 0;
	});

	it("writes ?q= after a pause in typing and removes it when cleared", async () => {
		window.history.replaceState({}, "", "/");
		render(Harness);
		const input = page.getByRole("textbox");
		await userEvent.fill(input, "abc");
		expect(window.location.search).toBe("");
		await wait(450);
		expect(window.location.search).toBe("?q=abc");

		await userEvent.clear(input);
		await wait(450);
		expect(window.location.search).toBe("");
	});

	it("starts from ?q= and builds links with it", async () => {
		window.history.replaceState({}, "", "/?q=sort%3Anew");
		render(Harness);
		await expect.element(page.getByRole("textbox")).toHaveValue("sort:new");
		await expect.element(page.getByRole("link")).toHaveAttribute("href", "/x?q=sort%3Anew");
	});

	it("saves a pending write on the page being left and leaves the destination alone", async () => {
		window.history.replaceState({}, "", "/skins");
		const screen = render(Harness);
		await userEvent.fill(page.getByRole("textbox"), "abc");
		nav.before.forEach((fn) => fn({ type: "link" }));
		expect(window.location.search).toBe("?q=abc");

		window.history.replaceState({}, "", "/skins/xyz");
		screen.unmount();
		await wait(450);
		expect(window.location.href).toMatch(/\/skins\/xyz$/);
	});

	it("drops a pending write on back/forward instead of stamping it on the destination", async () => {
		window.history.replaceState({}, "", "/skins");
		render(Harness);
		await userEvent.fill(page.getByRole("textbox"), "whitecat");
		// Back was pressed: by the time beforeNavigate runs, the address bar shows the destination.
		window.history.replaceState({}, "", "/");
		nav.before.forEach((fn) => fn({ type: "popstate" }));
		expect(window.location.href).toMatch(/\/$/);
		await wait(450);
		expect(window.location.href).toMatch(/\/$/);
	});

	it("re-reads q after a navigation and drops a write that was waiting", async () => {
		window.history.replaceState({}, "", "/");
		render(Harness);
		await userEvent.fill(page.getByRole("textbox"), "abc");
		window.history.replaceState({}, "", "/?q=back");
		nav.after.forEach((fn) => fn());
		await expect.element(page.getByRole("textbox")).toHaveValue("back");
		await wait(450);
		expect(window.location.search).toBe("?q=back");
	});

	it("reads q from the address bar when SvelteKit's page.url lacks it (back button)", async () => {
		window.history.replaceState({}, "", "/skins?q=sort%3Adownloads");
		render(Harness);
		await expect.element(page.getByRole("textbox")).toHaveValue("sort:downloads");

		window.history.replaceState({}, "", "/skins?q=sort%3Anew");
		nav.after.forEach((fn) => fn());
		await expect.element(page.getByRole("textbox")).toHaveValue("sort:new");
	});

	it("keeps other params and the hash when writing q", async () => {
		window.history.replaceState({}, "", "/?a=1#top");
		render(Harness);
		await userEvent.fill(page.getByRole("textbox"), "x y");
		await wait(450);
		expect(window.location.search).toBe("?a=1&q=x+y");
		expect(window.location.hash).toBe("#top");
	});

	it("tabHref sets the tab and keeps other params and the hash", () => {
		window.history.replaceState({}, "", "/player/1?tab=skins&a=1#top");
		expect(tabHref("setup")).toBe("/player/1?tab=setup&a=1#top");
	});

	it("tabHref writes a search that is still waiting first", async () => {
		window.history.replaceState({}, "", "/player/1?tab=skins");
		render(Harness);
		await userEvent.fill(page.getByRole("textbox"), "abc");
		expect(tabHref("about")).toBe("/player/1?tab=about&q=abc");
		expect(window.location.search).toBe("?tab=skins&q=abc");
	});

	it("sameTab counts a missing ?tab= as the tab the bar resolves it to", () => {
		const screen = render(Harness, { defaultTab: "skins" });
		const bare = new URL("http://x/p");
		expect(sameTab(bare, new URL("http://x/p?tab=skins"))).toBe(true);
		expect(sameTab(bare, new URL("http://x/p?tab=about"))).toBe(false);
		screen.unmount();
		expect(sameTab(bare, new URL("http://x/p?tab=skins"))).toBe(false);
	});

	it("onlyTabChanged ignores ?tab= and ?q= but not the path or other params", () => {
		expect(onlyTabChanged(new URL("http://x/p?tab=a&q=1"), new URL("http://x/p?tab=b"))).toBe(true);
		expect(onlyTabChanged(new URL("http://x/p?x=1"), new URL("http://x/p?x=2"))).toBe(false);
		expect(onlyTabChanged(new URL("http://x/p"), new URL("http://x/q"))).toBe(false);
	});
});
