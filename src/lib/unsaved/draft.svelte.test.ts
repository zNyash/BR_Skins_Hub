import { flushSync } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("svelte-sonner", () => ({ toast }));

import { createDraft } from "./draft.svelte";
import { createUnsavedGuard } from "./guard.svelte";

type Item = { name: string };

function setup(overrides: Partial<Parameters<typeof createDraft<Item>>[0]> = {}) {
	let loaded = $state.raw<Item>({ name: "a" });
	const send = vi.fn(async () => {});
	const reload = vi.fn(async () => {});
	const release = vi.fn();
	let draft!: ReturnType<typeof createDraft<Item>>;
	const stop = $effect.root(() => {
		draft = createDraft<Item>({
			loaded: () => loaded,
			isChanged: (d, base) => d.name !== base.name,
			send,
			reload,
			savedMessage: "Saved",
			release,
			...overrides
		});
	});
	flushSync();
	return {
		draft,
		send,
		reload,
		release,
		stop,
		load(item: Item) {
			loaded = item;
			flushSync();
		}
	};
}

beforeEach(() => {
	toast.error.mockReset();
	toast.success.mockReset();
});

describe("createDraft", () => {
	it("starts as a clean copy of the loaded item", () => {
		const { draft } = setup();
		expect(draft.draft).toEqual({ name: "a" });
		expect(draft.isDirty()).toBe(false);
	});

	it("follows a reload while untouched", () => {
		const { draft, load } = setup();
		load({ name: "b" });
		expect(draft.draft.name).toBe("b");
		expect(draft.isDirty()).toBe(false);
	});

	it("keeps edits through a reload, compared with the fresh data", () => {
		const { draft, load } = setup();
		draft.draft.name = "edited";
		flushSync();
		load({ name: "edited" });
		expect(draft.draft.name).toBe("edited");
		expect(draft.isDirty()).toBe(false);
	});

	it("reset goes back to the loaded item and releases the old draft", () => {
		const { draft, release } = setup();
		draft.draft.name = "edited";
		draft.reset();
		expect(draft.draft.name).toBe("a");
		expect(release).toHaveBeenCalledWith(expect.objectContaining({ name: "edited" }));
	});

	it("does not send a draft with a problem", async () => {
		const { draft, send } = setup({ problem: () => "Name is required" });
		await expect(draft.save()).rejects.toThrow("Name is required");
		expect(send).not.toHaveBeenCalled();
	});

	it("keeps the draft when sending fails", async () => {
		const send = vi.fn(async () => {
			throw new Error("Server said no");
		});
		const { draft, reload } = setup({ send });
		draft.draft.name = "edited";
		await expect(draft.save()).rejects.toThrow("Server said no");
		expect(reload).not.toHaveBeenCalled();
		expect(draft.draft.name).toBe("edited");
	});

	it("sends, reloads, then takes what the server stored", async () => {
		const reload = vi.fn(async () => load({ name: "tidied" }));
		const { draft, send, load } = setup({ reload });
		draft.draft.name = " tidied ";
		await draft.save();
		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({ name: " tidied " }),
			{ name: "a" },
			expect.any(Function)
		);
		expect(toast.success).toHaveBeenCalledWith("Saved");
		expect(draft.draft.name).toBe("tidied");
		expect(draft.isDirty()).toBe(false);
	});

	it("releases the draft when torn down", () => {
		const { stop, release } = setup();
		stop();
		expect(release).toHaveBeenCalledTimes(1);
	});

	it("exposes what send reports, and clears it when send ends", async () => {
		let seen: unknown;
		const { draft } = setup({
			send: async (_draft, _base, report) => {
				report({ label: "Uploading image", percent: 40 });
				seen = draft.status();
			}
		});
		draft.draft.name = "b";
		await draft.save();
		expect(seen).toEqual({ label: "Uploading image", percent: 40 });
		expect(draft.status()).toBeNull();
	});

	it("clears the status when send fails", async () => {
		const { draft } = setup({
			send: async (_draft, _base, report) => {
				report({ label: "Uploading image", percent: 10 });
				throw new Error("Image upload failed");
			}
		});
		draft.draft.name = "b";
		await expect(draft.save()).rejects.toThrow("Image upload failed");
		expect(draft.status()).toBeNull();
	});

	it("without reload, save only sends: no toast, the draft waits for the page", async () => {
		const { draft, send } = setup({ reload: undefined, savedMessage: undefined });
		draft.draft.name = "b";
		await draft.save();
		expect(send).toHaveBeenCalledTimes(1);
		expect(toast.success).not.toHaveBeenCalled();
		expect(draft.draft.name).toBe("b");
	});

	it("on a page's guard, takes what the server stored after the guard reloads", async () => {
		// The guard's own reload brings the tidied value, then it resets the saved editor.
		const h = setup({ reload: undefined, savedMessage: undefined });
		const g = createUnsavedGuard({
			tabSwitchKeepsDrafts: false,
			confirm: async () => true,
			redo: async () => {},
			reload: async () => h.load({ name: "tidied" }),
			savedMessage: "Profile saved"
		});
		g.add(h.draft);
		h.draft.draft.name = " tidied ";
		await g.save();
		expect(h.draft.draft.name).toBe("tidied");
		expect(h.draft.isDirty()).toBe(false);
		expect(toast.success).toHaveBeenCalledTimes(1);
	});

	it("without reload, a failed send keeps the draft dirty", async () => {
		const send = vi.fn(async () => {
			throw new Error("Nope");
		});
		const { draft } = setup({ send, reload: undefined, savedMessage: undefined });
		draft.draft.name = "b";
		await expect(draft.save()).rejects.toThrow("Nope");
		expect(draft.isDirty()).toBe(true);
	});
});
