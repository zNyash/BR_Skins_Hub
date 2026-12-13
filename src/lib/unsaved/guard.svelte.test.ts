import { afterEach, describe, expect, it, vi } from "vitest";
import { createUnsavedGuard, type Editor, type GuardOptions } from "./guard.svelte";

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("svelte-sonner", () => ({ toast }));
// Stands in for a tab bar that shows its Skins tab when the URL has no ?tab=.
vi.mock("$lib/page-url.svelte", async (original) => ({
	...(await original<typeof import("$lib/page-url.svelte")>()),
	sameTab: (a: URL, b: URL) =>
		(a.searchParams.get("tab") ?? "skins") === (b.searchParams.get("tab") ?? "skins")
}));

const url = (path: string) => new URL(path, "http://x");
const nav = (from: string | null, to: string | null, type = "link") => ({
	type,
	from: from === null ? null : url(from),
	to: to === null ? null : url(to),
	cancel: vi.fn()
});

function guard(options: Partial<GuardOptions> = {}) {
	return createUnsavedGuard({
		tabSwitchKeepsDrafts: false,
		confirm: vi.fn(async () => true),
		redo: vi.fn(async () => {}),
		...options
	});
}

function editor(overrides: Partial<Editor> = {}): Editor {
	return { isDirty: () => true, reset: vi.fn(), save: vi.fn(async () => {}), ...overrides };
}

const pending = () => {
	let finish!: () => void;
	const promise = new Promise<void>((resolve) => (finish = resolve));
	return { promise, finish };
};

afterEach(() => {
	vi.useRealTimers();
	vi.clearAllMocks();
});

describe("navigation", () => {
	it("allows a navigation when nothing is dirty", () => {
		const g = guard();
		g.add(editor({ isDirty: () => false }));
		const n = nav("/a", "/b");
		g.handle(n);
		expect(n.cancel).not.toHaveBeenCalled();
	});

	it("blocks a different path and shakes", () => {
		const g = guard();
		g.add(editor());
		const n = nav("/player/1", "/player/2");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
		expect(g.shakes).toBe(1);
		expect(g.shaking).toBe(true);
	});

	it("shakes for 600ms, restarting on each blocked attempt", () => {
		vi.useFakeTimers();
		const g = guard();
		g.shake();
		vi.advanceTimersByTime(300);
		g.shake();
		expect(g.shakes).toBe(2);
		vi.advanceTimersByTime(599);
		expect(g.shaking).toBe(true);
		vi.advanceTimersByTime(1);
		expect(g.shaking).toBe(false);
	});

	it("tab switch: allowed when drafts survive it, blocked otherwise", () => {
		const keeps = guard({ tabSwitchKeepsDrafts: true });
		keeps.add(editor());
		const allowed = nav("/p?tab=a", "/p?tab=b");
		keeps.handle(allowed);
		expect(allowed.cancel).not.toHaveBeenCalled();

		const drops = guard({ tabSwitchKeepsDrafts: false });
		drops.add(editor());
		const blocked = nav("/p?tab=a", "/p?tab=b");
		drops.handle(blocked);
		expect(blocked.cancel).toHaveBeenCalled();
		expect(drops.shakes).toBe(1);
	});

	it("a link to the tab already shown is allowed on a page that blocks tab switches", () => {
		const g = guard({ tabSwitchKeepsDrafts: false });
		g.add(editor());
		const n = nav("/player/1", "/player/1?tab=skins");
		g.handle(n);
		expect(n.cancel).not.toHaveBeenCalled();
		expect(g.shakes).toBe(0);
	});

	it("allows a change of only ?q= on every page", () => {
		const g = guard({ tabSwitchKeepsDrafts: false });
		g.add(editor());
		const n = nav("/p?tab=a&q=x", "/p?tab=a&q=y");
		g.handle(n);
		expect(n.cancel).not.toHaveBeenCalled();
	});

	it("leave cancels without shaking", () => {
		const g = guard();
		g.add(editor());
		const n = nav("/p", null, "leave");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
		expect(g.shakes).toBe(0);
	});

	it("leave cancels for asking editors too", () => {
		const g = guard();
		g.addAsking({ isDirty: () => true, discard: vi.fn() });
		const n = nav("/p", null, "leave");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
	});

	it("blocks while saving even when clean", async () => {
		const g = guard();
		const save = pending();
		let dirty = true;
		g.add(editor({ isDirty: () => dirty, save: () => save.promise }));
		const saving = g.save();
		dirty = false;
		const n = nav("/a", "/b");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
		save.finish();
		await saving;
		expect(g.saving).toBe(false);
	});

	it("an asking editor asks, discards and redoes the navigation", async () => {
		const confirm = vi.fn(async () => true);
		const redo = vi.fn(async () => {});
		const g = guard({ confirm, redo });
		const discard = vi.fn();
		g.addAsking({ isDirty: () => true, discard });
		const n = nav("/p", "/q");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
		await vi.waitFor(() => expect(redo).toHaveBeenCalledWith(url("/q"), false));
		expect(confirm).toHaveBeenCalledTimes(1);
		expect(discard).toHaveBeenCalled();
		expect(g.shakes).toBe(0);
	});

	it("an asking editor that is kept stays put", async () => {
		const confirm = vi.fn(async () => false);
		const redo = vi.fn(async () => {});
		const g = guard({ confirm, redo });
		const discard = vi.fn();
		g.addAsking({ isDirty: () => true, discard });
		g.handle(nav("/p", "/q"));
		await vi.waitFor(() => expect(confirm).toHaveBeenCalled());
		await Promise.resolve();
		expect(discard).not.toHaveBeenCalled();
		expect(redo).not.toHaveBeenCalled();
	});
});

describe("allow", () => {
	it("allow() shakes and refuses while dirty", () => {
		const g = guard();
		expect(g.allow()).toBe(true);
		g.add(editor());
		expect(g.allow()).toBe(false);
		expect(g.shakes).toBe(1);
	});
});

describe("save and reset", () => {
	it("save runs every dirty editor at once, one save at a time", async () => {
		const g = guard();
		const a = pending();
		const b = pending();
		const saveA = vi.fn(() => a.promise);
		const saveB = vi.fn(() => b.promise);
		g.add(editor({ save: saveA }));
		g.add(editor({ save: saveB }));
		g.add(editor({ isDirty: () => false, save: vi.fn() }));
		const first = g.save();
		const second = g.save();
		expect(saveA).toHaveBeenCalledTimes(1);
		expect(saveB).toHaveBeenCalledTimes(1);
		expect(g.saving).toBe(true);
		a.finish();
		b.finish();
		await Promise.all([first, second]);
		expect(g.saving).toBe(false);
	});

	it("save keeps a failed editor dirty", async () => {
		const reload = vi.fn(async () => {});
		const g = guard({ reload, savedMessage: "Profile saved" });
		g.add(editor({ save: async () => Promise.reject(new Error("Bio is too long")) }));
		g.add(editor());
		await g.save();
		expect(toast.error).toHaveBeenCalledWith("Bio is too long");
		expect(reload).toHaveBeenCalledTimes(1);
		expect(toast.success).not.toHaveBeenCalled();
	});

	it("save reloads once and says so when everything saved", async () => {
		const reload = vi.fn(async () => {});
		const g = guard({ reload, savedMessage: "Profile saved" });
		g.add(editor());
		g.add(editor());
		await g.save();
		expect(reload).toHaveBeenCalledTimes(1);
		expect(toast.success).toHaveBeenCalledWith("Profile saved");
	});

	it("calls onSaved once after every dirty editor saved", async () => {
		const order: string[] = [];
		const reload = vi.fn(async () => void order.push("reload"));
		const onSaved = vi.fn(() => void order.push("saved"));
		const g = guard({ reload, onSaved });
		g.add(editor());
		g.add(editor());
		await g.save();
		expect(onSaved).toHaveBeenCalledTimes(1);
		expect(order).toEqual(["reload", "saved"]);
	});

	it("doesn't call onSaved when any editor failed", async () => {
		const onSaved = vi.fn();
		const g = guard({ reload: async () => {}, onSaved });
		const failed = editor({ save: async () => Promise.reject(new Error("nope")) });
		g.add(failed);
		g.add(editor());
		await g.save();
		expect(onSaved).not.toHaveBeenCalled();
		expect(g.dirty).toBe(true);
	});

	it("after the reload, editors that saved take what the server stored", async () => {
		const order: string[] = [];
		const reload = vi.fn(async () => void order.push("reload"));
		const g = guard({ reload });
		const saved = editor({ reset: vi.fn(() => void order.push("reset")) });
		const failed = editor({ save: async () => Promise.reject(new Error("nope")) });
		g.add(saved);
		g.add(failed);
		await g.save();
		expect(order).toEqual(["reload", "reset"]);
		expect(failed.reset).not.toHaveBeenCalled();
	});

	it("reset resets every dirty bar editor", () => {
		const g = guard();
		const dirty = editor();
		const clean = editor({ isDirty: () => false });
		g.add(dirty);
		g.add(clean);
		g.reset();
		expect(dirty.reset).toHaveBeenCalled();
		expect(clean.reset).not.toHaveBeenCalled();
	});

	it("a removed editor no longer counts", () => {
		const g = guard();
		const remove = g.add(editor());
		expect(g.dirty).toBe(true);
		remove();
		expect(g.dirty).toBe(false);
	});
});
