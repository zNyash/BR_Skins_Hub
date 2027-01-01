import { describe, expect, it, vi } from "vitest";
import { createUnsavedGuard } from "$lib/unsaved/guard.svelte";
import { createLeaveCheck } from "./leave-check";

function guard({ dirty }: { dirty: boolean }) {
	const created = createUnsavedGuard({ tabSwitchKeepsDrafts: true });
	created.add({ isDirty: () => dirty, reset: () => {}, save: async () => {} });
	return created;
}

function check({ settingsDirty = false, pageDirty = false } = {}) {
	const settings = guard({ dirty: settingsDirty });
	const underneath = guard({ dirty: pageDirty });
	const showPage = vi.fn();
	const leave = createLeaveCheck({ settings, page: () => underneath, showPage });
	return { ...leave, settings, underneath, showPage };
}

describe("createLeaveCheck", () => {
	it("lets you leave when nothing is pending", () => {
		expect(check().mayLeave()).toBe(true);
	});

	it("shakes the window when it has edits", () => {
		const { mayLeave, settings, showPage } = check({ settingsDirty: true });
		expect(mayLeave()).toBe(false);
		expect(settings.shakes).toBe(1);
		expect(showPage).not.toHaveBeenCalled();
	});

	it("shows the page when it has edits", () => {
		const { mayLeave, showPage } = check({ pageDirty: true });
		expect(mayLeave()).toBe(false);
		expect(showPage).toHaveBeenCalledOnce();
	});

	it("only shakes the window when both have edits", () => {
		const { mayLeave, settings, underneath, showPage } = check({
			settingsDirty: true,
			pageDirty: true
		});
		expect(mayLeave()).toBe(false);
		expect(settings.shakes).toBe(1);
		expect(underneath.shakes).toBe(0);
		expect(showPage).not.toHaveBeenCalled();
	});

	it("asks only about the page in pageLetsGo", () => {
		expect(check({ settingsDirty: true }).pageLetsGo()).toBe(true);
	});

	it("lets you leave a page without a guard", () => {
		const leave = createLeaveCheck({
			settings: guard({ dirty: false }),
			page: () => null,
			showPage: vi.fn()
		});
		expect(leave.mayLeave()).toBe(true);
	});
});
