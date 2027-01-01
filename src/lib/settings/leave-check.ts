import type { UnsavedGuard } from "$lib/unsaved/guard.svelte";

/** Whether Settings, and the page it sits over, let something navigate away. */
export function createLeaveCheck(opts: {
	settings: UnsavedGuard;
	page: () => UnsavedGuard | null;
	showPage: () => void;
}) {
	/** False, after showing the page, when it has edits that would be lost. */
	function pageLetsGo(): boolean {
		const guard = opts.page();
		if (!guard) return true;
		if (!guard.dirty && !guard.saving) return true;
		opts.showPage();
		return false;
	}

	function mayLeave(): boolean {
		return opts.settings.allow() && pageLetsGo();
	}

	return { pageLetsGo, mayLeave };
}
