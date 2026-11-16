import { tick, untrack } from "svelte";
import { toast } from "svelte-sonner";

export type DraftOptions<T> = {
	/** The stored item, as the editor's fields. */
	loaded: () => T;
	isChanged: (draft: T, base: T) => boolean;
	/** Why the draft can't be saved yet, shown as a toast; null when it can. */
	problem?: (draft: T) => string | null;
	/** Uploads what's pending and sends the change. Gets the live draft, so it can swap in uploaded urls. */
	send: (draft: T, base: T) => Promise<void>;
	/** Reloads the data the editor reads, after a save. */
	reload: () => Promise<unknown>;
	savedMessage: string;
	/** Frees what a draft holds (blob urls) when it's thrown away. */
	release?: (draft: T) => void;
};

/**
 * One editable copy of a stored item, compared with it to know whether there's anything to save.
 * Call it while a component initializes.
 */
export function createDraft<T>(options: DraftOptions<T>) {
	const loaded = $derived(options.loaded());

	// The loaded data the draft was made from: Reset goes back to it, and Save compares against it.
	let base = $state.raw(untrack(() => loaded));
	let draft = $state(structuredClone(untrack(() => loaded)));

	const dirty = $derived(options.isChanged(draft, base));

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

	// Runs once, when the editor goes away.
	$effect(() => () => options.release?.(untrack(() => draft)));

	function replaceDraft(next: T) {
		options.release?.(draft);
		draft = structuredClone(next);
	}

	function reset() {
		replaceDraft(base);
	}

	// Never rejects: the unsaved bar awaits it, so every failure is a toast and the draft is kept.
	async function save() {
		const problem = options.problem?.(draft);
		if (problem) {
			toast.error(problem);
			return;
		}
		try {
			await options.send(draft, base);
		} catch (e) {
			toast.error((e as Error).message);
			return;
		}
		toast.success(options.savedMessage);
		try {
			await options.reload();
		} catch (e) {
			// Saved, but the data couldn't reload; the draft stays until it does.
			toast.error((e as Error).message);
			return;
		}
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
		reset,
		save
	};
}
