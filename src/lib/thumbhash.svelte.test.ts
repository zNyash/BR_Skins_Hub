import { describe, expect, it } from "vitest";
import { hashImage, placeholderUrl } from "./thumbhash";

async function picture(width: number, height: number, type: string): Promise<Blob> {
	const canvas = new OffscreenCanvas(width, height);
	const context = canvas.getContext("2d")!;
	const fill = context.createLinearGradient(0, 0, width, 0);
	fill.addColorStop(0, "#c0306a");
	fill.addColorStop(1, "#30a0c0");
	context.fillStyle = fill;
	context.fillRect(0, 0, width, height);
	return canvas.convertToBlob({ type });
}

async function load(src: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

describe("hashImage + placeholderUrl", () => {
	it("makes a placeholder the browser can show, shaped like the image", async () => {
		for (const type of ["image/png", "image/webp", "image/jpeg"]) {
			const hash = await hashImage(await picture(1920, 1080, type));
			expect(hash).toBeTruthy();
			const image = await load(placeholderUrl(hash!)!);
			expect(image.naturalWidth / image.naturalHeight).toBeCloseTo(16 / 9, 0);
		}
	});

	it("keeps the colors: the left edge is pink, the right edge blue", async () => {
		const image = await load(
			placeholderUrl((await hashImage(await picture(800, 450, "image/png")))!)!
		);
		const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
		const context = canvas.getContext("2d")!;
		context.drawImage(image, 0, 0);
		const y = Math.floor(image.naturalHeight / 2);
		const [lr, , lb] = context.getImageData(0, y, 1, 1).data;
		const [rr, , rb] = context.getImageData(image.naturalWidth - 1, y, 1, 1).data;
		expect(lr).toBeGreaterThan(lb);
		expect(rb).toBeGreaterThan(rr);
	});

	it("gives null for a file that isn't an image", async () => {
		expect(await hashImage(new Blob(["not an image"], { type: "image/png" }))).toBeNull();
	});
});
