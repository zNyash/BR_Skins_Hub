import { describe, expect, it, vi } from "vitest";
import { canSend, fillSlot } from "./request-form";

const file = new File(["x"], "shot.webp", { type: "image/webp" });
const good = {
	name: "Cool skin",
	download_url: "https://drive.google.com/file/d/abc/view",
	slots: { gameplay_1: file, song_select: file }
};

describe("canSend", () => {
	it("needs every required slot", () => {
		expect(canSend({ ...good, slots: { gameplay_1: file } }, 0)).toEqual({
			ok: false,
			reason: "slots"
		});
	});

	it("refuses at the pending limit", () => {
		expect(canSend(good, 3)).toEqual({ ok: false, reason: "limit" });
	});

	it("needs an http(s) download link", () => {
		for (const download_url of ["", "drive.google.com/abc", "ftp://host/skin.osk"]) {
			expect(canSend({ ...good, download_url }, 0)).toEqual({ ok: false, reason: "link" });
		}
	});
});

describe("fillSlot", () => {
	const png = new File(["x"], "shot.png", { type: "image/png" });

	it("puts the converted file in its slot and keeps the others", async () => {
		const converted = new File(["y"], "shot.webp", { type: "image/webp" });
		const slots = await fillSlot({ gameplay_1: file }, "song_select", png, async () => converted);
		expect(slots).toEqual({ gameplay_1: file, song_select: converted });
	});

	it("refuses a file that isn't an image without converting it", async () => {
		const convert = vi.fn(async (f: File) => f);
		const text = new File(["x"], "notes.txt", { type: "text/plain" });
		await expect(fillSlot({ gameplay_1: file }, "mods", text, convert)).rejects.toThrow();
		expect(convert).not.toHaveBeenCalled();
	});

	it("leaves the slots alone when conversion fails", async () => {
		const slots = { gameplay_1: file };
		await expect(
			fillSlot(slots, "gameplay_1", png, async () => {
				throw new Error("broken");
			})
		).rejects.toThrow("broken");
		expect(slots).toEqual({ gameplay_1: file });
	});
});
