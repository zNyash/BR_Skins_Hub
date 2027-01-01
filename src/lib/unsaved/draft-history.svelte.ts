import { untrack } from "svelte";
import { createHistory, type History } from "$lib/theme/history";

export type DraftHistoryOptions<T> = {
	draft: () => T;
	replace: (draft: T) => void;
	isDirty: () => boolean;
	/** The loaded data; when it changes under an untouched draft, the history starts over. */
	loaded: () => unknown;
	/** After undo, redo or a fresh start put other values in. */
	onreplaced?: () => void;
};

/** Changes share this group, and so one step, until `settle` closes it. */
const OPEN_STEP = "edit";

/**
 * Undo for a draft made with `createDraft`. It watches the draft, so whatever changes it is
 * recorded. Call while the component initializes.
 */
export function createDraftHistory<T>(options: DraftHistoryOptions<T>) {
	const snapshot = () => $state.snapshot(options.draft()) as T;
	const sameAsCurrent = (draft: T) => JSON.stringify(draft) === JSON.stringify(history.current);

	let history: History<T> = createHistory(untrack(snapshot));
	let lastLoaded = untrack(options.loaded);
	let held = false;
	let canUndo = $state(false);
	let canRedo = $state(false);

	function showButtons() {
		canUndo = history.canUndo;
		canRedo = history.canRedo;
	}

	function record() {
		const draft = snapshot();
		if (held || sameAsCurrent(draft)) return;
		history.commit(draft, OPEN_STEP);
		showButtons();
	}

	function startOver() {
		history = createHistory(snapshot());
		showButtons();
		options.onreplaced?.();
	}

	$effect(() => {
		const loaded = options.loaded();
		const draft = snapshot();
		untrack(() => {
			const isFresh = loaded !== lastLoaded;
			lastLoaded = loaded;
			if (isFresh && !options.isDirty() && !sameAsCurrent(draft)) startOver();
			else record();
		});
	});

	function settle() {
		record();
		history.endGroup();
	}

	function show(step: T) {
		options.replace(structuredClone(step));
		showButtons();
		options.onreplaced?.();
	}

	return {
		get canUndo() {
			return canUndo;
		},
		get canRedo() {
			return canRedo;
		},
		undo() {
			if (held) return;
			settle();
			if (history.canUndo) show(history.undo());
		},
		redo() {
			if (held) return;
			settle();
			if (history.canRedo) show(history.redo());
		},
		/** Closes the current step: the next change starts a new one. */
		settle,
		/** Records nothing until `release`, which makes everything that changed one step. */
		hold() {
			settle();
			held = true;
		},
		release() {
			held = false;
			settle();
		}
	};
}
