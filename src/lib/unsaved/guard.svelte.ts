import { tick } from "svelte";
import { toast } from "svelte-sonner";
import type { OskStatus } from "$lib/osk/drive-upload";
import { onlyTabChanged, sameTab } from "$lib/page-url.svelte";

export type SaveStatus = OskStatus;

export type Editor = {
	isDirty: () => boolean;
	reset: () => void;
	// May reject: the guard shows the error's message and the editor stays dirty.
	save: () => Promise<void>;
	status?: () => SaveStatus | null;
};

export type Nav = { type: string; from: URL | null; to: URL | null; cancel: () => void };

export type GuardOptions = {
	tabSwitchKeepsDrafts: boolean;
	reload?: () => Promise<unknown>;
	savedMessage?: string;
	/** The error toast when a save fails without a message of its own. */
	failedMessage?: string;
	/** After a save where every editor succeeded (e.g. the profile switches Edit off). */
	onSaved?: () => void;
};

export type UnsavedGuard = ReturnType<typeof createUnsavedGuard>;

const SHAKE_MS = 600;

export function createUnsavedGuard(options: GuardOptions) {
	const message = (reason: unknown) =>
		reason instanceof Error
			? reason.message
			: (options.failedMessage ?? "Couldn't save your changes");
	let editors = $state.raw<Editor[]>([]);
	let saving = $state(false);
	let shaking = $state(false);
	let shakes = $state(0);
	let shakeTimer: ReturnType<typeof setTimeout> | undefined;

	const dirty = () => editors.some((e) => e.isDirty());

	function shake() {
		clearTimeout(shakeTimer);
		shaking = true;
		shakes++;
		shakeTimer = setTimeout(() => (shaking = false), SHAKE_MS);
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
		shake,
		/** A new page: a shake from the last one doesn't carry over onto this one's bar. */
		stopShake() {
			clearTimeout(shakeTimer);
			shaking = false;
		},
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
				if (failed.length > 0) return;
				if (options.savedMessage) toast.success(options.savedMessage);
				options.onSaved?.();
			} finally {
				saving = false;
			}
		},
		handle(nav: Nav) {
			if (!dirty() && !saving) return;
			if (nav.type === "leave") return nav.cancel(); // the browser shows its own warning
			const tabSwitch = Boolean(nav.from && nav.to && onlyTabChanged(nav.from, nav.to));
			const same = Boolean(nav.from && nav.to && sameTab(nav.from, nav.to));
			if (tabSwitch && (options.tabSwitchKeepsDrafts || same)) return;
			nav.cancel();
			shake();
		}
	};
}
