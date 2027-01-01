import { flushSync } from "svelte";
import { toast } from "svelte-sonner";
import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard } from "$lib/unsaved/guard.svelte";
import "../../../../../routes/layout.css";

const request = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("$lib/api", async (original) => ({
	...(await original<typeof import("$lib/api")>()),
	request
}));
vi.mock("$lib/setup/device-catalog", () => ({ loadDevices: async () => [] }));

import TabletEditor from "./tablet-editor.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const saved = { area_w: 70, area_h: 40, center_x: 76, center_y: 47.5, full_w: 152, full_h: 95 };

function mount(tablet: Record<string, unknown> = saved) {
	const guard = createUnsavedGuard({ tabSwitchKeepsDrafts: false });
	const player = { _id: "p1", osu_id: 1, setup: { tablet }, devices: {} };
	const { container } = render(TabletEditor, {
		props: {
			player: player as unknown as PlayerWithSkins,
			main: { is: () => false, set: () => {} } as never
		},
		context: new Map([[UNSAVED_GUARD, guard]])
	});
	return { guard, container };
}

const width = () => page.getByLabelText("Area width");
const height = () => page.getByLabelText("Area height");
const centreX = () => page.getByLabelText("Centre X");
const undo = () => userEvent.keyboard("{Control>}z{/Control}");

async function areaOf(container: Element) {
	await expect.poll(() => container.querySelector("[data-area]")).not.toBeNull();
	return container.querySelector<HTMLElement>("[data-area]")!;
}

/** A mouse drag by this many px, held down until `drop`. */
function grab(el: Element, by: { x: number; y: number }) {
	const send = (type: string, x: number, y: number) => {
		const init = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse" };
		el.dispatchEvent(new PointerEvent(type, { ...init, clientX: 200 + x, clientY: 200 + y }));
		flushSync();
	};
	send("pointerdown", 0, 0);
	send("pointermove", by.x, by.y);
	return { drop: () => send("pointerup", by.x, by.y) };
}

beforeEach(async () => {
	// Made-up pointers can't be captured by the browser.
	vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
	await page.viewport(1280, 900);
});

describe("TabletEditor", () => {
	it("moves the area, makes the page dirty, and Ctrl+Z puts it back in one step", async () => {
		const { guard, container } = mount();
		const drag = grab(await areaOf(container), { x: 20, y: 0 });
		expect(Number((centreX().element() as HTMLInputElement).value)).toBeGreaterThan(76);
		drag.drop();
		expect(guard.dirty).toBe(true);
		await undo();
		await expect.element(centreX()).toHaveValue(76);
		expect(guard.dirty).toBe(false);
	});

	it("puts a cancelled drag back without an undo step", async () => {
		const { guard, container } = mount();
		grab(await areaOf(container), { x: 20, y: 0 });
		await userEvent.keyboard("{Escape}");
		await expect.element(centreX()).toHaveValue(76);
		expect(guard.dirty).toBe(false);
		await expect.element(page.getByRole("button", { name: "Undo" })).toBeDisabled();
	});

	it("undoes typing one field at a time, and redoes it", async () => {
		mount();
		await width().fill("80");
		await height().fill("50");
		await undo();
		await expect.element(height()).toHaveValue(40);
		await expect.element(width()).toHaveValue(80);
		await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
		await expect.element(height()).toHaveValue(50);
	});

	it("can undo the save bar's Reset", async () => {
		const { guard } = mount();
		await width().fill("80");
		guard.reset();
		await expect.element(width()).toHaveValue(70);
		await undo();
		await expect.element(width()).toHaveValue(80);
	});

	it("leaves Ctrl+Z alone in a field outside the card", async () => {
		mount();
		await width().fill("80");
		const other = document.body.appendChild(document.createElement("input"));
		await userEvent.type(other, "hi");
		await undo();
		expect(other.value).not.toBe("hi");
		await expect.element(width()).toHaveValue(80);
		other.remove();
	});

	it("keeps the proportions while typing, from the sizes it had when turned on", async () => {
		mount();
		await page.getByLabelText("Keep proportions").click();
		await width().fill("77");
		await expect.element(height()).toHaveValue(44);
		await height().fill("20");
		await expect.element(width()).toHaveValue(35);
		await width().clear();
		await expect.element(height()).toHaveValue(20);
	});

	it("shows the ratio on the drawing", async () => {
		const { container } = mount();
		await expect
			.poll(() => container.querySelector("[data-ratio]")?.textContent)
			.toContain("1.75 : 1");
	});

	it("has nothing to drag without the tablet's size", async () => {
		const { container } = mount({ area_w: 70, area_h: 40 });
		await expect.element(page.getByText("Full tablet size not set")).toBeVisible();
		expect(container.querySelector("[data-area]")).toBeNull();
	});

	it("says so when the browser blocks copying the settings path", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
		const error = vi.spyOn(toast, "error");
		mount();
		await page.getByRole("button", { name: "Import", exact: true }).click();
		await page.getByRole("button", { name: "Copy path" }).click();
		await expect
			.poll(() => error.mock.calls[0]?.[0])
			.toBe("Your browser blocked clipboard access. Check its permissions for this site.");
	});
});
