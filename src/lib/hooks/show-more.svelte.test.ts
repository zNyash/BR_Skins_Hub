import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { useShowMore } from "./show-more.svelte";

describe("useShowMore", () => {
	it("shows the first step, adds a step per more(), and starts over when resetOn changes", () => {
		let items = $state(Array.from({ length: 10 }, (_, i) => i));
		let query = $state("");
		const cleanup = $effect.root(() => {
			const list = useShowMore(
				() => items,
				() => query,
				4
			);
			flushSync();
			expect(list.shown).toEqual([0, 1, 2, 3]);
			expect(list.remaining).toBe(6);

			list.more();
			flushSync();
			expect(list.shown).toHaveLength(8);
			list.more();
			flushSync();
			expect(list.shown).toHaveLength(10);
			expect(list.remaining).toBe(0);

			query = "a";
			flushSync();
			expect(list.shown).toEqual([0, 1, 2, 3]);

			items = [7, 8];
			flushSync();
			expect(list.shown).toEqual([7, 8]);
		});
		cleanup();
	});
});
