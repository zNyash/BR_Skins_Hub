import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import LinkButton from "./link-button.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("LinkButton", () => {
	it("names the platform for links that share a handle", async () => {
		render(LinkButton, { type: "twitch", value: "znyash" });
		await expect.element(page.getByRole("link", { name: "Twitch: znyash" })).toBeVisible();
	});

	it("keeps the Discord username in place and announces the copy", async () => {
		const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
		render(LinkButton, { type: "discord", value: "znyash" });
		const chip = page.getByRole("button", { name: "Discord: znyash, copy username" });

		await chip.click();

		expect(writeText).toHaveBeenCalledWith("znyash");
		await expect.element(chip).toHaveTextContent("znyash");
		await expect.element(page.getByText("Copied")).toBeInTheDocument();
		expect(chip.element().querySelector("[data-state]")?.getAttribute("data-state")).toBe("copied");
	});

	it("shows the failure on the icon, not with a red chip", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("blocked"));
		render(LinkButton, { type: "discord", value: "znyash" });
		const chip = page.getByRole("button", { name: "Discord: znyash, copy username" });

		await chip.click();

		await expect.element(chip).toHaveTextContent("znyash");
		expect(chip.element().querySelector("[data-state]")?.getAttribute("data-state")).toBe("failed");
		expect(chip.element().className).not.toContain("bg-error");
	});
});
