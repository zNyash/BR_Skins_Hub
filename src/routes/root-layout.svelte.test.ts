import { mergeDictionary } from "$lib/i18n/core";
import { createRawSnippet, flushSync } from "svelte";
import { toast } from "svelte-sonner";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Layout from "./+layout.svelte";

const dict = mergeDictionary("en", []);
const { page, updated, afterNavigate } = vi.hoisted(() => ({
	afterNavigate: vi.fn(),
	page: { data: {}, url: new URL("http://x/"), state: {}, params: {}, route: { id: "/" } },
	updated: { current: true }
}));
vi.mock("$app/state", () => ({ page, updated, navigating: {} }));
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
		await view.rerender({ data: data({ kind: "session_ended", owner_osu_id: 1 }) } as never);
		await view.rerender({ data: data({ kind: "session_ended", owner_osu_id: 1 }) } as never);
		flushSync();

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
