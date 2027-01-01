import { error } from "@sveltejs/kit";
import { version } from "$app/environment";

// Staff data kept in the browser, so a page opens from its last data at once, even in a new tab.
// It's stored with Cache Storage, which has room for big lists; when that's missing or full, the
// copy in memory still works.

/** An older copy is still shown, but a fresh one is fetched behind it. */
export const REFRESH_AFTER_MS = 60_000;

const STORAGE = "brskins:kept";

export type KeptCopy<T> = {
	/** Reactive. Undefined until the first open() is done. */
	readonly value: T | undefined;
	/** Ready as soon as there is something to show. Throws only when there's no copy and the fetch fails. */
	open(viewer: number, fetch: typeof globalThis.fetch): Promise<void>;
	/** After a write: waits for fresh data. A failed fetch keeps what's on screen and doesn't throw. */
	reload(): Promise<void>;
};

/** What's stored: the answer's text, with who it was for and which build of the site asked. */
type Entry = { kept_at: number; version: string; viewer: number; text: string };

const forgetters: (() => void)[] = [];

// One at a time and in order, so a late write can't land after the delete meant to remove it.
let storageWork: Promise<unknown> = Promise.resolve();
function inStorage<R>(work: (storage: Cache) => Promise<R>): Promise<R | undefined> {
	const done = storageWork.then(async () => {
		try {
			return await work(await caches.open(STORAGE));
		} catch {
			return undefined;
		}
	});
	storageWork = done;
	return done;
}

/** Forgets every copy, in memory and in the browser. */
export async function clearKeptCopies(): Promise<void> {
	for (const forget of forgetters) forget();
	await inStorage(async () => caches.delete(STORAGE));
}

export function keepCopy<T>(url: string): KeptCopy<T> {
	let value = $state.raw<T>();
	/** What `value` was read from. */
	let kept: Entry | undefined;
	let viewer: number;
	let fetcher: typeof globalThis.fetch | undefined;
	// Requests are numbered: an answer only counts while nothing newer has started.
	let newest = 0;
	let pending: Promise<void> | undefined;
	let opening: Promise<void> | undefined;

	function forget() {
		newest++;
		pending = undefined;
		opening = undefined;
		kept = undefined;
		value = undefined;
	}
	forgetters.push(forget);

	function show(entry: Entry) {
		// The same text again keeps the same objects, so nothing is drawn again.
		if (entry.text !== kept?.text) value = JSON.parse(entry.text) as T;
		kept = entry;
	}

	const removeStored = () => inStorage((storage) => storage.delete(url));

	async function readStored(): Promise<Entry | undefined> {
		const entry = await inStorage(
			async (storage) => (await (await storage.match(url))?.json()) as Entry | undefined
		);
		return entry?.version === version && entry.viewer === viewer ? entry : undefined;
	}

	async function request(ask: typeof globalThis.fetch) {
		const number = ++newest;
		const isNewest = () => number === newest;

		const response = await ask(url);
		if (!isNewest()) return;
		if (!response.ok) {
			if (response.status === 401 || response.status === 403) {
				forget();
				void removeStored();
			}
			error(response.status, await response.json().catch(() => ({ message: response.statusText })));
		}
		const text = await response.text();
		if (!isNewest()) return;

		const entry: Entry = { kept_at: Date.now(), version, viewer, text };
		show(entry);
		void inStorage(async (storage) => {
			if (isNewest()) await storage.put(url, new Response(JSON.stringify(entry)));
		});
	}

	function refresh(ask: typeof globalThis.fetch): Promise<void> {
		const started = request(ask).finally(() => {
			if (pending === started) pending = undefined;
		});
		pending = started;
		return started;
	}

	function refreshIfOld(ask: typeof globalThis.fetch) {
		if (pending || !kept) return;
		const age = Date.now() - kept.kept_at;
		// A negative age means the computer's clock was changed.
		if (age >= 0 && age < REFRESH_AFTER_MS) return;
		// If it fails, the copy stays and the next visit tries again.
		refresh(ask).catch(() => {});
	}

	async function firstOpen(ask: typeof globalThis.fetch) {
		const before = newest;
		const stored = await readStored();
		if (stored && before === newest) show(stored);
		// An answer can be overtaken by a newer request, so this waits until one has landed.
		while (value === undefined) await (pending ?? refresh(ask));
		refreshIfOld(ask);
	}

	return {
		get value() {
			return value;
		},
		async open(nextViewer, fetch) {
			fetcher = fetch;
			if (viewer !== nextViewer) forget();
			viewer = nextViewer;
			if (value !== undefined) return refreshIfOld(fetch);

			if (!opening) {
				const started = firstOpen(fetch).finally(() => {
					if (opening === started) opening = undefined;
				});
				opening = started;
			}
			await opening;
		},
		async reload() {
			if (kept) kept = { ...kept, kept_at: 0 };
			void removeStored();
			// Nothing has been opened yet, so the next open() asks anyway.
			if (!fetcher) return;
			refresh(fetcher).catch(() => {});
			while (pending) await pending.catch(() => {});
		}
	};
}
