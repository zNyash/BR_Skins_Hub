export type ConfirmOptions = {
	title: string;
	description?: string;
	confirmLabel?: string;
	cancelLabel?: string;
	destructive?: boolean;
};

type Pending = ConfirmOptions & { resolve: (confirmed: boolean) => void };

export const confirmState = $state<{ pending: Pending | null }>({ pending: null });

export function askConfirm(options: ConfirmOptions): Promise<boolean> {
	// A newer question replaces one still open; the old one counts as cancelled.
	confirmState.pending?.resolve(false);
	return new Promise((resolve) => {
		confirmState.pending = { ...options, resolve };
	});
}

export function answerConfirm(confirmed: boolean) {
	const pending = confirmState.pending;
	confirmState.pending = null;
	pending?.resolve(confirmed);
}
