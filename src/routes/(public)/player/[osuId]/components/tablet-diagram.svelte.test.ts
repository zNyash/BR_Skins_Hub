import type { ComponentProps } from "svelte";
import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import "../../../../../routes/layout.css";
import TabletDiagram from "./tablet-diagram.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const full = { full_w: 152, full_h: 95, area_w: 70, area_h: 39.38 };

function mount(
	tablet: ComponentProps<typeof TabletDiagram>["tablet"],
	size = "h-[300px] w-[400px]"
) {
	return render(TabletDiagram, { props: { tablet, class: size } });
}

/** The box laid over the tablet: it takes the pointer and holds the crosshair. */
async function tabletBox(container: Element) {
	await expect.poll(() => container.querySelector("[data-crosshair]")).not.toBeNull();
	return container.querySelector<HTMLElement>("[data-crosshair]")!;
}

describe("TabletDiagram", () => {
	it("shows the full size above and the area size inside", async () => {
		mount(full);
		await expect.element(page.getByText("152 × 95", { exact: true })).toBeVisible();
		await expect.element(page.getByText("70 × 39.38", { exact: true })).toBeVisible();
	});

	it("names the drawing with the area and the centre", async () => {
		mount(full);
		const drawing = page.getByRole("img");
		await expect.element(drawing).toBeInTheDocument();
		const name = drawing.element().getAttribute("aria-label");
		expect(name).toContain("70");
		expect(name).toContain("152 × 95");
	});

	it("has no crosshair without a full size", async () => {
		const { container } = mount({ area_w: 70, area_h: 39.38 });
		await expect.element(page.getByText("Full tablet size not set")).toBeVisible();
		expect(container.querySelector("[data-crosshair]")).toBeNull();
	});

	it("doesn't light the edge when the area is the whole tablet", async () => {
		const { container } = mount({ ...full, area_w: 152, area_h: 95 });
		await page.elementLocator(await tabletBox(container)).hover();
		expect(container.querySelector("[data-full-area]")).not.toBeNull();
		expect(container.querySelector("svg")!.innerHTML).not.toContain("stroke-player-ring");
	});

	it("warns when the area is bigger than the tablet", async () => {
		mount({ ...full, area_w: 170, area_h: 95.63 });
		await expect.element(page.getByText("Area goes past the tablet's edge")).toBeVisible();
	});

	it("marks the area's top-left corner when it is turned, so a half turn shows", async () => {
		const { container } = mount({ ...full, rotation: 180 });
		await expect.element(page.getByRole("img")).toBeInTheDocument();
		const marker = container.querySelector("[data-rotation-marker]")!;
		expect(marker).not.toBeNull();
		// Inside the turned group, so it lands bottom-right.
		expect(marker.closest("g")!.getAttribute("transform")).toMatch(/^rotate\(180 /);
	});

	it("has no corner marker without rotation", async () => {
		const { container } = mount({ ...full, rotation: 0 });
		await expect.element(page.getByRole("img")).toBeInTheDocument();
		expect(container.querySelector("[data-rotation-marker]")).toBeNull();
	});

	it("moves the readout with the pointer", async () => {
		const { container } = mount(full);
		await page.elementLocator(await tabletBox(container)).hover();
		const readout = container.querySelector("[data-readout]")!;
		await expect.poll(() => readout.textContent).toMatch(/^\d+\.\d, \d+\.\d\smm$/);
	});

	it("lights up on the tablet only, not on the empty space beside it", async () => {
		// Much wider than the tablet's shape, so there is empty slot on both sides.
		const { container } = mount(full, "h-[200px] w-[600px]");
		const box = await tabletBox(container);
		const slot = box.parentElement!;
		const svg = container.querySelector("svg")!;

		await page.elementLocator(slot).hover({ position: { x: 4, y: slot.clientHeight / 2 } });
		// The pointer may still be there from the last test, so the fade is waited out.
		await expect.poll(() => getComputedStyle(box).opacity).toBe("0");
		expect(svg.innerHTML).not.toContain("stroke-player-ring");

		await page.elementLocator(box).hover();
		await expect.poll(() => getComputedStyle(box).opacity).toBe("1");
		expect(svg.innerHTML).toContain("stroke-player-ring");

		await page.elementLocator(slot).hover({ position: { x: 4, y: slot.clientHeight / 2 } });
		await expect.poll(() => getComputedStyle(box).opacity).toBe("0");
		expect(svg.innerHTML).not.toContain("stroke-player-ring");
	});
});
