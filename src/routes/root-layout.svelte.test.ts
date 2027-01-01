import { mergeDictionary } from "$lib/i18n/core";
import { createRawSnippet, flushSync } from "svelte";
import { toast } from "svelte-sonner";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { fakePage as page } from "$lib/settings/__tests__/fake-page.svelte";
import { clearKeptCopies, keepCopy } from "$lib/kept-copy.svelte";
import Layout from "./+layout.svelte";

const dict = mergeDictionary("en", []);
const { updated, afterNavigate } = vi.hoisted(() => ({
	afterNavigate: vi.fn(),
	updated: { current: true }
}));
// Reactive, so new page data reruns what reads it, like a real reload.
vi.mock("$app/state", async () => ({
	page: (await import("$lib/settings/__tests__/fake-page.svelte")).fakePage,
	updated,
	navigating: {}
}));
vi.mock("$app/navigation", async (original) => ({
	...(await original()),
	afterNavigate,
	onNavigate: () => {},
	beforeNavigate: () => {}
}));
vi.mock("svelte-sonner", async (original) => ({
	...(await original()),
	toast: vi.fn()
}));

const data = (login_notice: unknown) => ({
	user: null,
	inbox: null,
	locale: "en" as const,
	dict,
	login_notice
});

describe("root layout notes", () => {
	it("shows each one once, however often the page data reloads", async () => {
		page.data = data(null);
		const children = createRawSnippet(() => ({ render: () => "<p>page</p>" }));
		const view = render(Layout, {
			data: data({ kind: "session_ended", owner_osu_id: 1 }),
			children
		} as never);
		flushSync();
		for (let reload = 0; reload < 2; reload++) {
			page.data = { ...data(null), dict: { ...dict } };
			await view.rerender({ data: data({ kind: "session_ended", owner_osu_id: 1 }) } as never);
			flushSync();
		}

		const shown = vi.mocked(toast).mock.calls.map(([message]) => message);
		expect(shown).toEqual([
			dict["public.login_notice.session_ended"],
			dict["public.update.available"]
		]);
	});
});

describe("root layout navigation", () => {
	it("handles the first load of a page with ssr off, which comes from no url", () => {
		page.data = data(null);
		const children = createRawSnippet(() => ({ render: () => "<p>page</p>" }));
		render(Layout, { data: data(null), children } as never);

		const onArrival = afterNavigate.mock.lastCall![0];
		const to = { url: new URL("http://x/dashboard/theme") };
		expect(() => onArrival({ from: { url: null }, to })).not.toThrow();
	});
});

describe("root layout kept copies", () => {
	const storedCopies = async () => (await (await caches.open("brskins:kept")).keys()).length;
	const signedIn = { ...data(null), user: { osu_id: 1, look: null } };

	it.each([
		["forgets them once signed out", data(null), 0],
		["keeps them while signed in", signedIn, 1]
	])("%s", async (_what, layoutData, left) => {
		await clearKeptCopies();
		await keepCopy("/api/list").open(1, async () => new Response('["a"]'));
		await expect.poll(storedCopies).toBe(1);

		page.data = layoutData;
		const children = createRawSnippet(() => ({ render: () => "<p>page</p>" }));
		render(Layout, { data: layoutData, children } as never);
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(await storedCopies()).toBe(left);
	});
});
