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
	it("blocks a different path and shakes", () => {
		const g = guard();
		g.add(editor());
		const n = nav("/player/1", "/player/2");
		g.handle(n);
		expect(n.cancel).toHaveBeenCalled();
		expect(g.shakes).toBe(1);
		expect(g.shaking).toBe(true);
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
});

describe("shake", () => {
	it("stops on the next page instead of carrying over", () => {
		const g = guard();
		g.add(editor());
		g.handle(nav("/a", "/b"));
		expect(g.shaking).toBe(true);
		g.stopShake();
		expect(g.shaking).toBe(false);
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
});
