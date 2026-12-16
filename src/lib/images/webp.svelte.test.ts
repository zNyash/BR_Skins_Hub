import { describe, expect, it } from "vitest";
import { toWebp } from "./webp";

async function png(width: number, height: number): Promise<File> {
	const canvas = new OffscreenCanvas(width, height);
	const context = canvas.getContext("2d")!;
	context.fillStyle = "#c0306a";
	context.fillRect(0, 0, width, height);
	const blob = await canvas.convertToBlob({ type: "image/png" });
	return new File([blob], "shot.png", { type: "image/png" });
}

async function size(file: File) {
	const bitmap = await createImageBitmap(file);
	const result = { width: bitmap.width, height: bitmap.height };
	bitmap.close();
	return result;
}

describe("toWebp", () => {
	it("scales a big image down to 1920 on its longest side, keeping the shape", async () => {
		const file = await toWebp(await png(4000, 1000));
		expect(file.type).toBe("image/webp");
		expect(file.name).toBe("shot.webp");
		expect(await size(file)).toEqual({ width: 1920, height: 480 });
	});

	it("leaves a small image at its own size", async () => {
		const file = await toWebp(await png(800, 600));
		expect(file.type).toBe("image/webp");
		expect(await size(file)).toEqual({ width: 800, height: 600 });
	});

	it("rejects a file that isn't an image", async () => {
		const text = new File(["not an image"], "notes.txt", { type: "text/plain" });
		await expect(toWebp(text)).rejects.toThrow();
	});
});
