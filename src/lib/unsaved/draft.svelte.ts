import { tick, untrack } from "svelte";
import { toast } from "svelte-sonner";
import type { SaveStatus } from "./guard.svelte";

export type { SaveStatus };
export type Report = (status: SaveStatus | null) => void;

export type DraftOptions<T> = {
	loaded: () => T;
	isChanged: (draft: T, base: T) => boolean;
	problem?: (draft: T) => string | null;
	/** Uploads what's pending and sends the change. Gets the live draft, so it can swap in uploaded urls. */
	send: (draft: T, base: T, report: Report) => Promise<void>;
	reload?: () => Promise<unknown>;
	savedMessage?: string;
	release?: (draft: T) => void;
};

export function createDraft<T>(options: DraftOptions<T>) {
	const loaded = $derived(options.loaded());

	// The loaded data the draft was made from: Reset goes back to it, and Save compares against it.
	let base = $state.raw(untrack(() => loaded));
	let draft = $state(structuredClone(untrack(() => loaded)));

	const dirty = $derived(options.isChanged(draft, base));
	let status = $state<SaveStatus | null>(null);

	// When the data reloads (e.g. after an osu! sync), an untouched draft follows it; one with edits
	// is kept, and only compared against the fresh data from now on.
	$effect.pre(() => {
		const next = loaded;
		untrack(() => {
			if (next === base) return;
			if (!dirty) replaceDraft(next);
			base = next;
		});
	});

	$effect(() => () => options.release?.(untrack(() => draft)));

	function replaceDraft(next: T) {
		options.release?.(draft);
		draft = structuredClone(next);
	}

	function reset() {
		replaceDraft(base);
	}

	// Rejects on failure: the unsaved bar shows the message, and the draft is kept.
	async function save() {
		const problem = options.problem?.(draft);
		if (problem) throw new Error(problem);
		try {
			await options.send(draft, base, (next) => (status = next));
		} finally {
			status = null;
		}
		// Without its own reload, the page's guard reloads once for every editor, then resets this one.
		if (!options.reload) return;
		if (options.savedMessage) toast.success(options.savedMessage);
		// Saved, but if the data can't reload the draft stays until it does.
		await options.reload();
		await tick();
		// The server tidies some values (trims, drops blanks), so take what it stored.
		base = loaded;
		reset();
	}

	return {
		get draft() {
			return draft;
		},
		set draft(value) {
			draft = value;
		},
		isDirty: () => dirty,
		status: () => status,
		reset,
		save
	};
}
