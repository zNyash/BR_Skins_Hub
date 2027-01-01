import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import type { LinkedDevice } from "$lib/setup/setup";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { formatDay } from "@brskins/ui/dates";
import Harness from "./__tests__/device-dialog-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const photo = (name: string) =>
	`data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" id="${name}"/>`;
const ADDED = Date.UTC(2026, 10, 12, 12);

const device = {
	_id: "d1" as LinkedDevice["_id"],
	name: "Logitech G Pro",
	image_url: photo("default"),
	added_at: ADDED,
	colors: [
		{ name: "Black", image_url: photo("black") },
		{ name: "White", image_url: photo("white") },
		{ name: "Pink", image_url: photo("pink") }
	]
} as LinkedDevice;

async function openDialog(props: Partial<ComponentProps<typeof Harness>> = {}) {
	render(Harness, {
		device,
		kind: "Mouse",
		color: "White",
		dashboardHref: undefined,
		signedIn: true,
		...props
	});
	await page.getByRole("button", { name: "Open device" }).click();
}

const chip = (name: string) => page.getByRole("button", { name, exact: true });
const photoSrc = () => page.getByRole("img").element().getAttribute("src");

describe("DeviceDialog", () => {
	it("shows the device's name, kind, photo and the day it was added", async () => {
		await openDialog();
		const dialog = page.getByRole("dialog", { name: "Logitech G Pro" });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog.getByText("Mouse", { exact: true })).toBeVisible();
		await expect.element(page.getByRole("img")).toBeInTheDocument();
		await expect.element(page.getByText(`Added ${formatDay(ADDED, "en-US")}`)).toBeVisible();
		await expect.element(page.getByText(/Updated/)).not.toBeInTheDocument();
	});

	it("shows when it was updated", async () => {
		await openDialog({ device: { ...device, updated_at: Date.now() - 3 * 24 * 3600 * 1000 } });
		await expect.element(page.getByText(/Updated 3 days ago/)).toBeVisible();
	});

	it("names who added and updated it, for staff", async () => {
		await openDialog({
			device: { ...device, updated_at: Date.now() - 3 * 24 * 3600 * 1000 },
			credit: { added_by: "Ana", updated_by: "Carla" }
		});
		const line = `Added ${formatDay(ADDED, "en-US")} by Ana · Updated 3 days ago by Carla`;
		await expect.element(page.getByText(line)).toBeVisible();
	});

	it("says a synced tablet came from the sync", async () => {
		await openDialog({ credit: { synced: true } });
		await expect.element(page.getByText(/by OpenTabletDriver sync/)).toBeVisible();
	});

	it("starts on the player's color and swaps the photo per chip", async () => {
		await openDialog();
		await expect.element(chip("White")).toHaveAttribute("aria-pressed", "true");
		expect(photoSrc()).toBe(photo("white"));
		await chip("Black").click();
		await expect.element(chip("Black")).toHaveAttribute("aria-pressed", "true");
		expect(photoSrc()).toBe(photo("black"));
	});

	it("is back on the player's color when opened again", async () => {
		await openDialog();
		await chip("Black").click();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
		await page.getByRole("button", { name: "Open device" }).click();
		await expect.element(chip("White")).toHaveAttribute("aria-pressed", "true");
	});

	it("has no Colors row with one color", async () => {
		await openDialog({ device: { ...device, colors: device.colors?.slice(0, 1) } });
		await expect.element(page.getByRole("dialog")).toBeVisible();
		await expect.element(page.getByText("Colors")).not.toBeInTheDocument();
	});

	it("asks a signed-out visitor to sign in to report", async () => {
		await openDialog({ signedIn: false });
		const link = page.getByRole("link", { name: "Sign in to report" });
		await expect
			.element(link)
			.toHaveAttribute("href", expect.stringContaining("/auth/login?from="));
		await expect.element(chip("Report")).not.toBeInTheDocument();
		await expect.element(page.getByText("View on dashboard")).not.toBeInTheDocument();
	});

	it("offers Report and, to staff, the dashboard", async () => {
		await openDialog({ dashboardHref: "/dashboard/devices/d1" });
		await expect
			.element(page.getByRole("link", { name: "View on dashboard" }))
			.toHaveAttribute("href", "/dashboard/devices/d1");
		await chip("Report").click();
		await expect.element(page.getByRole("dialog", { name: /Report/ })).toBeVisible();
		await expect
			.element(page.getByRole("dialog", { name: "Logitech G Pro", exact: true }))
			.not.toBeInTheDocument();
	});

	it("gives focus back to the opener after the report dialog", async () => {
		await openDialog();
		await chip("Report").click();
		await expect.element(page.getByRole("dialog", { name: /Report/ })).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(chip("Open device")).toHaveFocus();
	});

	it("gives focus back to the opener on Escape", async () => {
		await openDialog();
		await expect.element(page.getByRole("dialog")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(chip("Open device")).toHaveFocus();
	});
});
