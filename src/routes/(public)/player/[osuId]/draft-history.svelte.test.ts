import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { createDraft } from "$lib/unsaved/draft.svelte";
import { createDraftHistory } from "./draft-history.svelte";

type Area = { w: number; h: number };

function setup() {
	let loaded = $state.raw<Area>({ w: 70, h: 40 });
	const onreplaced = vi.fn();
	let draft!: ReturnType<typeof createDraft<Area>>;
	let history!: ReturnType<typeof createDraftHistory<Area>>;
	$effect.root(() => {
		draft = createDraft<Area>({
			loaded: () => loaded,
			isChanged: (a, b) => a.w !== b.w || a.h !== b.h,
			send: async () => {}
		});
		history = createDraftHistory<Area>({
			draft: () => draft.draft,
			replace: (next) => {
				draft.draft = next;
			},
			isDirty: draft.isDirty,
			loaded: () => loaded,
			onreplaced
		});
	});
	flushSync();
	return {
		draft,
		history,
		onreplaced,
		edit(change: Partial<Area>) {
			Object.assign(draft.draft, change);
			flushSync();
		},
		load(next: Area) {
			loaded = next;
			flushSync();
		},
		undo() {
			history.undo();
			flushSync();
		},
		redo() {
			history.redo();
			flushSync();
		}
	};
}

describe("createDraftHistory", () => {
	it("makes the edits until settle one step", () => {
		const { draft, history, edit, undo } = setup();
		edit({ w: 7 });
		edit({ w: 75 });
		history.settle();
		edit({ h: 50 });
		undo();
		expect(draft.draft).toEqual({ w: 75, h: 40 });
		undo();
		expect(draft.draft).toEqual({ w: 70, h: 40 });
		expect(draft.isDirty()).toBe(false);
		expect(history.canUndo).toBe(false);
	});

	it("redoes what was undone", () => {
		const { draft, history, edit, undo, redo, onreplaced } = setup();
		edit({ w: 75 });
		undo();
		expect(history.canRedo).toBe(true);
		redo();
		expect(draft.draft).toEqual({ w: 75, h: 40 });
		expect(onreplaced).toHaveBeenCalledTimes(2);
	});

	it("makes a held drag one step", () => {
		const { draft, history, edit, undo } = setup();
		edit({ h: 41 });
		history.hold();
		edit({ w: 71 });
		edit({ w: 72 });
		history.release();
		undo();
		expect(draft.draft).toEqual({ w: 70, h: 41 });
	});

	it("leaves no step for a drag that ended where it began, and keeps redo", () => {
		const { history, edit, undo } = setup();
		edit({ h: 41 });
		undo();
		history.hold();
		edit({ w: 72 });
		edit({ w: 70 });
		history.release();
		expect(history.canUndo).toBe(false);
		expect(history.canRedo).toBe(true);
	});

	it("undoes nothing in the middle of a drag", () => {
		const { draft, history, edit, undo } = setup();
		edit({ h: 41 });
		history.hold();
		edit({ w: 72 });
		undo();
		expect(draft.draft).toEqual({ w: 72, h: 41 });
	});

	it("can undo a Reset that came right after typing", () => {
		const { draft, history, edit, undo } = setup();
		edit({ w: 75 });
		history.settle();
		draft.reset();
		history.settle();
		flushSync();
		expect(draft.draft).toEqual({ w: 70, h: 40 });
		undo();
		expect(draft.draft).toEqual({ w: 75, h: 40 });
	});

	it("starts over when fresh data replaces an untouched draft", () => {
		const { draft, history, load, edit, undo } = setup();
		edit({ w: 75 });
		undo();
		load({ w: 100, h: 60 });
		expect(draft.draft).toEqual({ w: 100, h: 60 });
		expect(history.canUndo).toBe(false);
		expect(history.canRedo).toBe(false);
	});

	it("keeps its steps when fresh data arrives under edits", () => {
		const { draft, history, load, edit, undo } = setup();
		edit({ w: 75 });
		load({ w: 100, h: 60 });
		expect(draft.draft).toEqual({ w: 75, h: 40 });
		expect(history.canUndo).toBe(true);
		undo();
		expect(draft.draft).toEqual({ w: 70, h: 40 });
	});
});
