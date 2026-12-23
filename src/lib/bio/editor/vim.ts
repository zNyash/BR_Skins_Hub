// Vim's :w, :q, :wq and :x save the page (which also ends Edit mode, like the Save button); :q!
// throws the edits away and ends it.

export type VimAction = "save" | "discard";

/** What an ex command, as typed after `:`, should do. */
export function vimAction(input: string): VimAction {
	return input.trim().endsWith("!") ? "discard" : "save";
}

type VimApi = {
	defineEx: (
		name: string,
		prefix: string,
		fn: (cm: unknown, params: { input: string }) => void
	) => void;
};

let current: ((action: VimAction) => void) | null = null;
let defined = false;

/** Routes the save and quit commands to the editor on screen; Vim's commands are global. */
export function useVimCommands(vim: VimApi, onAction: (action: VimAction) => void): () => void {
	current = onAction;
	if (!defined) {
		defined = true;
		const run = (_cm: unknown, params: { input: string }) => current?.(vimAction(params.input));
		vim.defineEx("write", "w", run);
		vim.defineEx("quit", "q", run);
		vim.defineEx("wq", "wq", run);
		vim.defineEx("xit", "x", run);
	}
	return () => {
		if (current === onAction) current = null;
	};
}
