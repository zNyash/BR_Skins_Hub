import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/links-editor-harness.svelte";

describe("LinksEditor", () => {
	it("switches the platform as a URL is typed, and keeps the handle on leaving", async () => {
		render(Harness, { initial: [{ type: "custom", value: "" }] });
		await page.getByRole("textbox", { name: "Link" }).fill("https://www.twitter.com/VitorNyash_");
		await expect
			.element(page.getByRole("combobox", { name: "Link type" }))
			.toHaveTextContent("twitter");

		await userEvent.tab();
		await expect
			.element(page.getByTestId("links"))
			.toHaveTextContent('[{"type":"twitter","value":"VitorNyash_"}]');
	});

	it("keeps the chosen platform for a bare handle", async () => {
		render(Harness, { initial: [{ type: "twitch", value: "" }] });
		await page.getByRole("textbox", { name: "Link" }).fill("@someone");
		await userEvent.tab();
		await expect
			.element(page.getByTestId("links"))
			.toHaveTextContent('[{"type":"twitch","value":"someone"}]');
	});

	it("keeps the chosen platform while a URL is half typed", async () => {
		render(Harness, { initial: [{ type: "kick", value: "" }] });
		await page.getByRole("textbox", { name: "Link" }).fill("https://t");
		await expect
			.element(page.getByRole("combobox", { name: "Link type" }))
			.toHaveTextContent("kick");
	});
});
