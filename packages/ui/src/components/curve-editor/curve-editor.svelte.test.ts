import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./curve-editor-harness.svelte";

type Curve = [number, number, number, number];

function setup(samples?: number[]) {
	const state = { value: [0.4, 0.25, 0.8, 0.95] as Curve };
	render(Harness, { samples, onvalue: (v: Curve) => (state.value = v) });
	return state;
}

describe("CurveEditor", () => {
	it("moves the start handle with arrows, 0.1 with shift", async () => {
		const state = setup();
		(page.getByRole("slider", { name: /start handle/i }).element() as SVGElement).focus();
		await userEvent.keyboard("{ArrowRight}");
		await expect.poll(() => state.value[0]).toBe(0.41);
		await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
		await expect.poll(() => state.value[1]).toBe(0.35);
	});

	it("clamps x to 0..1", async () => {
		const state = setup();
		(page.getByRole("slider", { name: /start handle/i }).element() as SVGElement).focus();
		await userEvent.keyboard("{ArrowRight}".repeat(100));
		await expect.poll(() => state.value[0]).toBe(1);
	});

	it("updates from the number fields", async () => {
		const state = setup();
		await page.getByRole("spinbutton", { name: "x2" }).fill("0.5");
		await expect.poll(() => state.value[2]).toBe(0.5);
	});

	it("draws a dot per sample", async () => {
		setup([0, 0.5, 1]);
		await expect.poll(() => document.querySelectorAll("circle[data-sample]").length).toBe(3);
	});
});
