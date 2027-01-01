import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { BoardDrag } from "../board-drag.svelte";
import { RoadmapBoard } from "../board.svelte";
import GroupNameDialog from "./group-name-dialog.svelte";
import type { Card } from "$convex/lib/roadmap";

vi.mock("$app/navigation", () => ({ invalidate: vi.fn() }));

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const cards: Card[] = [
	{ _id: "a", title: "Alpha", stage: "backlog", rank: 0 },
	{ _id: "b", title: "Beta", stage: "backlog", rank: 1 }
];

describe("GroupNameDialog", () => {
	it("keeps the typed name when the board reloads", async () => {
		const board = new RoadmapBoard(cards);
		const drag = new BoardDrag(board);
		render(GroupNameDialog, { board, drag });
		drag.naming = { dragged: "b", target: "a" };
		const name = page.getByRole("textbox", { name: "Feature name" });
		await expect.element(name).toHaveValue("Alpha");

		await name.fill("My feature");
		board.reset(cards.map((c) => ({ ...c })));
		await new Promise((r) => requestAnimationFrame(r));
		await expect.element(name).toHaveValue("My feature");
	});
});
