import { describe, expect, it, vi } from "vitest";
import { canSend, fillSlot, uploadOrder } from "./request-form";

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

	it("needs a name", () => {
		expect(canSend({ ...good, name: "   " }, 0)).toEqual({ ok: false, reason: "name" });
	});

	it("is ok with a name, a link and the required slots", () => {
		expect(canSend(good, 2)).toEqual({ ok: true });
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

describe("uploadOrder", () => {
	it("lists the filled slots in slot order and maps urls back", () => {
		const a = new File(["a"], "a.webp");
		const b = new File(["b"], "b.webp");
		const c = new File(["c"], "c.webp");
		const order = uploadOrder({ result_top: c, song_select: b, gameplay_1: a });
		expect(order.files).toEqual([a, b, c]);
		expect(order.images(["u1", "u2", "u3"])).toEqual({
			gameplay_1: "u1",
			song_select: "u2",
			result_top: "u3"
		});
	});
});
