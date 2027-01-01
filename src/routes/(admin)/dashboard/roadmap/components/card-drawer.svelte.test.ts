import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { BoardDrag } from "../board-drag.svelte";
import { RoadmapBoard } from "../board.svelte";
import Harness from "./__tests__/drawer-harness.svelte";
import type { Card } from "$convex/lib/roadmap";

const { invalidate } = vi.hoisted(() => ({ invalidate: vi.fn() }));
vi.mock("$app/navigation", () => ({ invalidate }));

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const card = (fields: Partial<Card> = {}): Card => ({
	_id: "a",
	title: "Alpha",
	stage: "backlog",
	rank: 0,
	summary: "old summary",
	...fields
});

function setup() {
	const board = new RoadmapBoard([card()]);
	const save = vi.spyOn(board, "save").mockResolvedValue();
	const screen = render(Harness, { board, drag: new BoardDrag(board), id: "a" });
	return { board, save, screen };
}

describe("CardDrawer", () => {
	it("saves typed notes when the drawer closes before the field loses focus", async () => {
		const { save, screen } = setup();
		const notes = page.getByPlaceholder("Files, decisions, what done looks like");
		await notes.fill("typed, never blurred");
		await screen.rerender({ id: null });

		expect(save).toHaveBeenCalledWith({
			kind: "update",
			id: "a",
			patch: { notes: "typed, never blurred" }
		});
	});

	it("takes a change made elsewhere instead of writing the old text back", async () => {
		const { board, save } = setup();
		const summary = page.getByPlaceholder("One or two lines, shown on the card");
		await expect.element(summary).toHaveValue("old summary");

		board.reset([card({ summary: "edited from the CLI" })]);
		await expect.element(summary).toHaveValue("edited from the CLI");
		await summary.click();
		(document.activeElement as HTMLElement).blur();

		expect(save).not.toHaveBeenCalled();
	});

	it("keeps the typed text when its save fails, until a later save works", async () => {
		const board = new RoadmapBoard([card()]);
		// The reload after a failed save brings back the stored card.
		invalidate.mockImplementation(async () => board.reset([card()]));
		const fetch = vi.fn(async () => new Response("{}", { status: 500 }));
		vi.stubGlobal("fetch", fetch);
		render(Harness, { board, drag: new BoardDrag(board), id: "a" });
		const summary = page.getByPlaceholder("One or two lines, shown on the card");

		await summary.fill("typed summary");
		(document.activeElement as HTMLElement).blur();
		await expect.poll(() => invalidate.mock.calls.length).toBe(1);
		expect(board.cards[0].summary).toBe("old summary");
		await expect.element(summary).toHaveValue("typed summary");

		fetch.mockImplementation(async () => new Response(null, { status: 204 }));
		await summary.click();
		(document.activeElement as HTMLElement).blur();
		await expect.poll(() => fetch.mock.calls.length).toBe(2);

		board.reset([card({ summary: "edited from the CLI" })]);
		await expect.element(summary).toHaveValue("edited from the CLI");
		vi.unstubAllGlobals();
	});

	it("forgets a failed save's text once the field is typed over", async () => {
		const board = new RoadmapBoard([card()]);
		invalidate.mockReset().mockImplementation(async () => board.reset([card()]));
		vi.stubGlobal("fetch", async () => new Response("{}", { status: 500 }));
		render(Harness, { board, drag: new BoardDrag(board), id: "a" });
		const summary = page.getByPlaceholder("One or two lines, shown on the card");

		await summary.fill("typed summary");
		(document.activeElement as HTMLElement).blur();
		await expect.poll(() => invalidate.mock.calls.length).toBe(1);
		await expect.element(summary).toHaveValue("typed summary");

		await summary.fill("old summary");
		(document.activeElement as HTMLElement).blur();
		board.reset([card()]);
		await expect.element(summary).toHaveValue("old summary");
		vi.unstubAllGlobals();
	});
});
