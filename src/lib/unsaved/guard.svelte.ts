import { tick } from "svelte";
import { toast } from "svelte-sonner";
import type { OskStatus } from "$lib/osk/drive-upload";

export type SaveStatus = OskStatus;

export type Editor = {
	isDirty: () => boolean;
	reset: () => void;
	// May reject: the guard shows the error's message and the editor stays dirty.
	save: () => Promise<void>;
	status?: () => SaveStatus | null;
};

// An editor that covers the bar (a modal), so it asks with the discard dialog instead.
export type AskingEditor = { isDirty: () => boolean; discard: () => void };

export type Nav = { type: string; from: URL | null; to: URL | null; cancel: () => void };

export type GuardOptions = {
	tabSwitchKeepsDrafts: boolean;
	reload?: () => Promise<unknown>;
	savedMessage?: string;
	confirm: () => Promise<boolean>;
	redo: (to: URL, tabSwitch: boolean) => Promise<void>;
};

export type UnsavedGuard = ReturnType<typeof createUnsavedGuard>;

const SHAKE_MS = 600;

const paramsWithout = (url: URL, ...names: string[]) =>
	[...url.searchParams]
		.filter(([name]) => !names.includes(name))
		.map(([name, value]) => `${name}=${value}`)
		.sort()
		.join("&");

// Same page and params, only `?tab=` (or `?q=`) differs. `?q=` is ignored because typing rewrites it
// with a shallow replaceState, which leaves the router's idea of the current URL (`from`) behind.
export function onlyTabChanged(from: URL, to: URL): boolean {
	return (
		from.pathname === to.pathname &&
		paramsWithout(from, "tab", "q") === paramsWithout(to, "tab", "q")
	);
}

const message = (reason: unknown) =>
	reason instanceof Error ? reason.message : "Couldn't save your changes";

export function createUnsavedGuard(options: GuardOptions) {
	let editors = $state.raw<Editor[]>([]);
	let asking = $state.raw<AskingEditor[]>([]);
	let saving = $state(false);
	let shaking = $state(false);
	let shakes = $state(0);
	let shakeTimer: ReturnType<typeof setTimeout> | undefined;
	let prompting = false;
	// Set while redoing a navigation the user agreed to, so the guard lets it through.
	let bypass = false;

	const dirty = () => editors.some((e) => e.isDirty());
	const askingDirty = () => asking.some((e) => e.isDirty());

	function shake() {
		clearTimeout(shakeTimer);
		shaking = true;
		shakes++;
		shakeTimer = setTimeout(() => (shaking = false), SHAKE_MS);
	}

	async function askDiscard(): Promise<boolean> {
		const confirmed = await options.confirm();
		if (confirmed) asking.filter((e) => e.isDirty()).forEach((e) => e.discard());
		return confirmed;
	}

	// The dialog is async, so the navigation was already cancelled; it's redone if the user agrees.
	async function askThenRedo(to: URL, tabSwitch: boolean) {
		if (prompting) return;
		prompting = true;
		const confirmed = await askDiscard();
		prompting = false;
		if (!confirmed) return;
		if (dirty() || saving) return shake();
		bypass = true;
		try {
			await options.redo(to, tabSwitch);
		} finally {
			bypass = false;
		}
	}

	return {
		get dirty() {
			return dirty();
		},
		get saving() {
			return saving;
		},
		get status() {
			for (const e of editors) {
				const status = e.status?.();
				if (status) return status;
			}
			return null;
		},
		get shaking() {
			return shaking;
		},
		get shakes() {
			return shakes;
		},
		add(editor: Editor) {
			editors = [...editors, editor];
			return () => (editors = editors.filter((e) => e !== editor));
		},
		addAsking(editor: AskingEditor) {
			asking = [...asking, editor];
			return () => (asking = asking.filter((e) => e !== editor));
		},
		shake,
		askDiscard,
		allow() {
			if (!dirty() && !saving) return true;
			shake();
			return false;
		},
		reset() {
			editors.filter((e) => e.isDirty()).forEach((e) => e.reset());
		},
		async save() {
			if (saving) return; // a second click while the requests are pending does nothing
			const pending = editors.filter((e) => e.isDirty());
			if (pending.length === 0) return;
			saving = true;
			try {
				const results = await Promise.allSettled(pending.map((e) => e.save()));
				const failed = results.filter((r) => r.status === "rejected");
				for (const r of failed) toast.error(message(r.reason));
				if (failed.length === results.length) return;
				try {
					await options.reload?.();
				} catch (e) {
					toast.error(message(e));
					return;
				}
				// The server tidies some values (trims, drops blank links), so the saved editors take
				// what it stored instead of keeping what was typed.
				await tick();
				pending.filter((_, i) => results[i].status === "fulfilled").forEach((e) => e.reset());
				if (failed.length === 0 && options.savedMessage) toast.success(options.savedMessage);
			} finally {
				saving = false;
			}
		},
		handle(nav: Nav) {
			if (bypass || (!dirty() && !saving && !askingDirty())) return;
			if (nav.type === "leave") return nav.cancel(); // the browser shows its own warning
			const tabSwitch = Boolean(nav.from && nav.to && onlyTabChanged(nav.from, nav.to));
			const sameTab = nav.from?.searchParams.get("tab") === nav.to?.searchParams.get("tab");
			if (tabSwitch && (options.tabSwitchKeepsDrafts || sameTab)) return;
			nav.cancel();
			if (askingDirty() && nav.to) void askThenRedo(nav.to, tabSwitch);
			else shake();
		}
	};
}
