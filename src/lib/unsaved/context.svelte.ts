import { getContext, onMount, setContext, untrack } from "svelte";
import { afterNavigate, beforeNavigate } from "$app/navigation";
import {
	createUnsavedGuard,
	type Editor,
	type GuardOptions,
	type UnsavedGuard
} from "./guard.svelte";

export const UNSAVED_GUARD = Symbol("unsaved-guard");

// Call while the page's component initializes; its editors and bar find the guard below it.
export function provideGuard(options: GuardOptions): UnsavedGuard {
	const guard = createUnsavedGuard(options);
	setContext(UNSAVED_GUARD, guard);
	beforeNavigate((n) =>
		guard.handle({
			type: n.type,
			from: n.from?.url ?? null,
			to: n.to?.url ?? null,
			cancel: () => n.cancel()
		})
	);
	afterNavigate(() => guard.stopShake());
	return guard;
}

let mountedPageGuard: UnsavedGuard | null = null;

/** provideGuard for a page: Settings, which sits over it, can also ask it before leaving. */
export function providePageGuard(options: GuardOptions): UnsavedGuard {
	const guard = provideGuard(options);
	// onMount never runs on the server, so one request's guard can't reach another's.
	onMount(() => {
		mountedPageGuard = guard;
		return () => {
			if (mountedPageGuard === guard) mountedPageGuard = null;
		};
	});
	return guard;
}

export function pageGuard(): UnsavedGuard | null {
	return mountedPageGuard;
}

export function useGuard(): UnsavedGuard {
	const guard = getContext<UnsavedGuard | undefined>(UNSAVED_GUARD);
	if (!guard) throw new Error("No unsaved guard on this page");
	return guard;
}

// Adding reads the guard's editor list, so it's untracked: the effect would otherwise rerun on its
// own write, forever.
export function registerEditor(editor: Editor) {
	const guard = useGuard();
	$effect(() => untrack(() => guard.add(editor)));
}
