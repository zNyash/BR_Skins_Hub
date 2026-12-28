import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./popover-harness.svelte";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("Popover", () => {
	it("opens on hover and closes after leaving", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Open" }).hover();
		await expect.element(page.getByText("Inside")).toBeVisible();
		await page.getByRole("button", { name: "Outside" }).hover();
		await wait(200);
		await expect.element(page.getByText("Inside")).not.toBeInTheDocument();
	});

	it("waits 400ms of hover before opening, so passing over does nothing", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Open" }).hover();
		await wait(100);
		expect(page.getByText("Inside").query()).toBeNull();
		await page.getByRole("button", { name: "Outside" }).hover();
		await wait(300);
		expect(page.getByText("Inside").query()).toBeNull();
	});

	it("pins on click and closes on outside click", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Open" }).click();
		await page.getByRole("button", { name: "Outside" }).hover();
		await wait(200);
		await expect.element(page.getByText("Inside")).toBeVisible();
		await page.getByRole("button", { name: "Outside" }).click();
		await expect.element(page.getByText("Inside")).not.toBeInTheDocument();
	});

	it("stays open while focus moves into it, and Escape closes it", async () => {
		render(Harness);
		await userEvent.tab();
		await expect.element(page.getByText("Inside")).toBeVisible();
		await userEvent.tab();
		await expect.element(page.getByRole("button", { name: "Inner" })).toHaveFocus();
		await wait(200);
		await expect.element(page.getByText("Inside")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByText("Inside")).not.toBeInTheDocument();
	});

	it("closes the open one at once when another opens", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Open" }).hover();
		await expect.element(page.getByText("Inside")).toBeVisible();
		await page.getByRole("button", { name: "Second" }).hover();
		// Checked right away: the first one must not wait out its hide delay.
		expect([...document.querySelectorAll(":popover-open")].map((el) => el.textContent)).toEqual([
			"Other"
		]);
	});
	it("opens on keyboard focus but not on focus a script returns after a click", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Outside" }).click();
		page.getByRole("button", { name: "Second" }).element().focus();
		await wait(100);
		expect(page.getByText("Other").query()).toBeNull();
		await userEvent.tab();
		await userEvent.tab({ shift: true });
		await expect.element(page.getByText("Other")).toBeVisible();
	});
});
