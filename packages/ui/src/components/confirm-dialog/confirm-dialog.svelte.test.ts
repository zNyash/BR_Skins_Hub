import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { askConfirm } from "@brskins/ui/confirm-dialog";
import { answerConfirm } from "./confirm.svelte";
import Harness from "./confirm-dialog-harness.svelte";

describe("ConfirmDialog", () => {
	it("opens above a dialog that mounted after it", async () => {
		render(Harness);
		await page.getByRole("button", { name: "Mount editor" }).click();
		const editor = page.getByRole("dialog", { name: "Editor" });
		await expect.element(editor).toBeVisible();

		void askConfirm({ title: "Discard your unsaved changes?" });
		const confirm = page.getByRole("dialog", { name: "Discard your unsaved changes?" });
		await expect.element(confirm).toBeVisible();

		// Both dialogs share one z-index, so the one later in the document paints on top.
		const order = editor.element().compareDocumentPosition(confirm.element());
		expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

		answerConfirm(false);
		await expect.element(confirm).not.toBeInTheDocument();
	});
});
