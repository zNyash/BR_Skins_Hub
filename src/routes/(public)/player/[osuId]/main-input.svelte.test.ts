import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import type { PlayerWithSkins } from "$lib/types";

vi.mock("./save-setup", () => ({ sendSetup: vi.fn(async () => {}) }));

import { createMainInput } from "./main-input.svelte";
import { sendSetup } from "./save-setup";

const player = { _id: "p1", setup: { main_input: "mouse" } } as unknown as PlayerWithSkins;

function mainInput() {
	let main!: ReturnType<typeof createMainInput>;
	const stop = $effect.root(() => {
		main = createMainInput(() => player);
	});
	flushSync();
	return { main, stop };
}

describe("main input", () => {
	it("main input moves between cards", () => {
		const { main, stop } = mainInput();
		main.set("tablet", true);
		expect(main.is("tablet")).toBe(true);
		expect(main.is("mouse")).toBe(false);
		expect(main.isDirty()).toBe(true);
		main.set("tablet", false);
		expect(main.is("tablet")).toBe(false);
		expect(main.is("mouse")).toBe(false);
		main.reset();
		expect(main.is("mouse")).toBe(true);
		expect(main.isDirty()).toBe(false);
		stop();
	});

	it("saves only main_input", async () => {
		const { main, stop } = mainInput();
		main.set("tablet", true);
		await main.save();
		expect(sendSetup).toHaveBeenCalledWith("p1", { main_input: "tablet" });
		stop();
	});
});
