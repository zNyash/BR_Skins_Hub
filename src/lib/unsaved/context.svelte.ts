import { getContext, setContext, untrack } from "svelte";
import { beforeNavigate, goto } from "$app/navigation";
import { askConfirm } from "@brskins/ui/confirm-dialog";
import {
	createUnsavedGuard,
	type AskingEditor,
	type Editor,
	type GuardOptions,
	type UnsavedGuard
} from "./guard.svelte";

export const UNSAVED_GUARD = Symbol("unsaved-guard");

// Call while the page's component initializes; its editors and bar find the guard below it.
export function provideGuard(
	options: Pick<GuardOptions, "tabSwitchKeepsDrafts" | "reload" | "savedMessage" | "onSaved">
): UnsavedGuard {
	const guard = createUnsavedGuard({
		...options,
		confirm: () =>
			askConfirm({
				title: "Discard your unsaved changes?",
				description: "What you typed hasn't been saved yet.",
				confirmLabel: "Discard",
				cancelLabel: "Keep editing",
				destructive: true
			}),
		// The target comes from SvelteKit's own navigation, so there's nothing to resolve().
		redo: (to, tabSwitch) =>
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			goto(to, tabSwitch ? { replaceState: true, noScroll: true, keepFocus: true } : {})
	});
	setContext(UNSAVED_GUARD, guard);
	beforeNavigate((n) =>
		guard.handle({
			type: n.type,
			from: n.from?.url ?? null,
			to: n.to?.url ?? null,
			cancel: () => n.cancel()
		})
	);
	return guard;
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

export function registerAsking(editor: AskingEditor) {
	const guard = useGuard();
	$effect(() => untrack(() => guard.addAsking(editor)));
}
