import { describe, expect, it } from "vitest";
import { resolveImageUrls, uploadPending, type ImageItem } from "./skin-images";

describe("resolveImageUrls", () => {
	const url = (u: string): ImageItem => ({ id: u, kind: "url", url: u });
	const file = (name: string): ImageItem => ({
		id: `blob:${name}`,
		kind: "file",
		file: new File([], name),
		preview: `blob:${name}`
	});

	it("keeps existing urls as they are", () => {
		expect(resolveImageUrls([url("a"), url("b")], [])).toEqual(["a", "b"]);
	});

	it("replaces files with uploaded urls in order, keeping positions", () => {
		const items = [file("new1"), url("old"), file("new2")];
		expect(resolveImageUrls(items, ["up1", "up2"])).toEqual(["up1", "old", "up2"]);
	});

	it("throws when the number of uploads does not match the number of files", () => {
		expect(() => resolveImageUrls([file("x"), file("y")], ["only-one"])).toThrow();
		expect(() => resolveImageUrls([url("a")], ["extra"])).toThrow();
	});
});

describe("uploadPending", () => {
	const url = (u: string): ImageItem => ({ id: u, kind: "url", url: u });
	const file = (name: string): ImageItem => ({
		id: `blob:${name}`,
		kind: "file",
		file: new File([], name),
		preview: `blob:${name}`
	});
	const options = { onProgress: () => {}, failed: "upload failed" };

	it("uploads only the files and swaps them for urls in place", async () => {
		const items = [file("a"), url("old"), file("b")];
		const sent: string[] = [];
		const urls = await uploadPending(
			items,
			async (files) => files.map((f) => (sent.push(f.name), `up-${f.name}`)),
			options
		);
		expect(sent).toEqual(["a", "b"]);
		expect(urls).toEqual(["up-a", "old", "up-b"]);
		expect(items.every((item) => item.kind === "url")).toBe(true);
	});

	it("keeps each new image's hash, and the hashes of images already there", async () => {
		const items = [file("a"), { ...url("old"), hash: "hold" }, file("b")];
		await uploadPending(items, async (files) => files.map((f) => `up-${f.name}`), {
			...options,
			hash: async (f) => (f.name === "a" ? "ha" : null)
		});
		expect(items).toEqual([
			{ id: "up-a", kind: "url", url: "up-a", hash: "ha" },
			{ id: "old", kind: "url", url: "old", hash: "hold" },
			{ id: "up-b", kind: "url", url: "up-b" }
		]);
	});

	it("doesn't call the uploader when nothing is pending", async () => {
		let called = false;
		const urls = await uploadPending([url("x")], async () => ((called = true), []), options);
		expect(urls).toEqual(["x"]);
		expect(called).toBe(false);
	});

	it("keeps the files when the upload fails", async () => {
		const items = [file("a")];
		await expect(uploadPending(items, async () => undefined, options)).rejects.toThrow(
			"upload failed"
		);
		expect(items[0].kind).toBe("file");
	});
});
