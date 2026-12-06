import "../../../../routes/layout.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/line-tabs-harness.svelte";

function indicator() {
	return document.querySelector<HTMLElement>("[data-slot=tabs-indicator]")!;
}

function lineUp(trigger: HTMLElement) {
	const list = trigger.closest<HTMLElement>("[data-slot=tabs-list]")!;
	const bar = indicator();
	return {
		x: Math.round(trigger.getBoundingClientRect().left - list.getBoundingClientRect().left),
		width: Math.round(trigger.getBoundingClientRect().width),
		barX: Math.round(parseFloat(bar.style.translate)),
		barWidth: Math.round(parseFloat(bar.style.scale.split(" ")[0]))
	};
}

describe("line tabs", () => {
	it("puts one underline under the active tab and moves it on change", async () => {
		render(Harness);
		const one = page.getByRole("tab", { name: "One" });
		const two = page.getByRole("tab", { name: /second/ });
		await expect.element(one).toHaveAttribute("aria-selected", "true");
		await expect
			.poll(() => {
				const l = lineUp(one.element() as HTMLElement);
				return [l.barX, l.barWidth];
			})
			.toEqual([
				lineUp(one.element() as HTMLElement).x,
				lineUp(one.element() as HTMLElement).width
			]);

		await two.click();
		await expect
			.poll(() => {
				const l = lineUp(two.element() as HTMLElement);
				return l.barX === l.x && l.barWidth === l.width;
			})
			.toBe(true);
	});

	it("places the underline by layout, ignoring a tab that is mid-animation", async () => {
		render(Harness);
		const two = page.getByRole("tab", { name: /second/ });
		const el = two.element() as HTMLElement;
		// What a reorder's flip animation does for a moment: the tab drawn 50px off its slot.
		el.style.transform = "translateX(50px)";
		await two.click();
		await expect
			.poll(() => Math.round(parseFloat(indicator().style.translate)))
			.toBe(el.offsetLeft);
	});

	it("keeps the per-tab underline until the shared one is placed", async () => {
		render(Harness);
		await expect.poll(() => indicator()?.isConnected ?? false).toBe(true);
		expect(document.querySelector("[data-slot=tabs-list]")!.hasAttribute("data-indicator")).toBe(
			true
		);
	});
});
