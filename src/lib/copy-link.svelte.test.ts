import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { toast } from "svelte-sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCopyLink } from "./copy-link.svelte";

Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

afterEach(() => vi.restoreAllMocks());

describe("useCopyLink", () => {
	it("says the link was copied", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
		const clipboard = useCopyLink();
		await clipboard.copy("http://x/skins/a");
		expect(clipboard.copied).toBe(true);
	});

	it("says the browser blocked it instead, when the clipboard refuses", async () => {
		vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
		const error = vi.spyOn(toast, "error");
		const clipboard = useCopyLink();
		await clipboard.copy("http://x/skins/a");
		expect(clipboard.copied).toBe(false);
		expect(error).toHaveBeenCalledWith(
			"Your browser blocked clipboard access. Check its permissions for this site."
		);
	});
});
