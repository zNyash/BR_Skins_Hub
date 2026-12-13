import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { BoardDrag } from "../board-drag.svelte";
import { RoadmapBoard } from "../board.svelte";
import Harness from "./__tests__/drawer-harness.svelte";
import type { Card } from "$convex/lib/roadmap";

vi.mock("$app/navigation", () => ({ invalidate: vi.fn() }));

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
});
