import { beforeEach, expect, test, vi } from "vitest";
import { flushSync } from "svelte";

// The router isn't running: this stands in for the state it keeps on each history entry.
const router = vi.hoisted(() => ({ page: { state: {} as App.PageState } }));
vi.mock("$app/state", () => router);
vi.mock("$app/navigation", () => ({
	replaceState: (_url: string, state: App.PageState) => (router.page.state = state)
}));

import { useShowMore } from "./show-more.svelte";

const items = Array.from({ length: 10 }, (_, i) => i);

function open(search = { value: "" }) {
	let list!: ReturnType<typeof useShowMore<number>>;
	const close = $effect.root(() => {
		list = useShowMore(
			() => items,
			() => [search.value],
			4
		);
	});
	return { list, close };
}

beforeEach(() => {
	router.page.state = {};
});

test("each Load more adds a step, until nothing is left", () => {
	const { list, close } = open();
	expect(list.shown).toEqual([0, 1, 2, 3]);
	expect(list.remaining).toBe(6);
	list.more();
	list.more();
	expect(list.shown).toEqual(items);
	expect(list.remaining).toBe(0);
	close();
});

test("a new search starts from the first step again", () => {
	const search = $state({ value: "" });
	const { list, close } = open(search);
	list.more();
	search.value = "abc";
	flushSync();
	expect(list.shown).toHaveLength(4);
	close();
});

test("Back finds as many items as were loaded", () => {
	const first = open();
	first.list.more();
	first.close();

	const back = open();
	expect(back.list.shown).toHaveLength(8);
	back.close();
});

test("a count loaded for another search isn't brought back", () => {
	const first = open({ value: "abc" });
	first.list.more();
	first.close();

	const other = open({ value: "" });
	expect(other.list.shown).toHaveLength(4);
	other.close();
});

test("Load more keeps the other state of the page", () => {
	router.page.state = { settingsOpened: true };
	const { list, close } = open();
	list.more();
	expect(router.page.state.settingsOpened).toBe(true);
	close();
});
