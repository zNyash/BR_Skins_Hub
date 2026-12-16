import { describe, expect, it, vi } from "vitest";
import { RoadmapBoard } from "./board.svelte";

const { invalidate } = vi.hoisted(() => ({ invalidate: vi.fn() }));
vi.mock("$app/navigation", () => ({ invalidate }));
import type { Card } from "$convex/lib/roadmap";

const make = (_id: string, fields: Partial<Card> = {}): Card => ({
	_id,
	title: _id,
	stage: "backlog",
	rank: 0,
	...fields
});

describe("RoadmapBoard", () => {
	it("a read-only board saves nothing and has nothing to undo", async () => {
		const fetchSpy = vi.spyOn(globalThis, "fetch");
		const board = new RoadmapBoard([make("a"), make("b", { rank: 1 })], true);
		await board.save({ kind: "move", id: "b", parent_id: null, stage: "ideas", rank: 0 });
		expect(board.columns.backlog.map((c) => c._id)).toEqual(["a", "b"]);
		expect(await board.undo()).toBe(false);
		expect(fetchSpy).not.toHaveBeenCalled();
		fetchSpy.mockRestore();
	});

	it("apply move re-ranks between neighbours", () => {
		const board = new RoadmapBoard([
			make("a", { rank: 1 }),
			make("b", { rank: 2 }),
			make("c", { rank: 3 })
		]);
		board.apply({ kind: "move", id: "c", parent_id: null, stage: "backlog", rank: 1.5 });
		expect(board.columns.backlog.map((c) => c._id)).toEqual(["a", "c", "b"]);
	});

	it("apply move into another stage stamps shipped", () => {
		const board = new RoadmapBoard([make("a")]);
		board.apply({ kind: "move", id: "a", parent_id: null, stage: "shipped", rank: 0 });
		expect(board.columns.shipped[0].shipped_at).toBeTypeOf("number");
	});

	it("apply group new creates a feature in the target's place", () => {
		const board = new RoadmapBoard([
			make("x", { stage: "ideas", rank: 4 }),
			make("y", { stage: "ideas", rank: 9 })
		]);
		board.apply({ kind: "group", dragged: "y", target: "x", title: "Both", tempId: "tmp" });
		const [feature] = board.columns.ideas;
		expect(feature).toMatchObject({ _id: "tmp", title: "Both", rank: 4 });
		expect(feature.children.map((c) => c._id)).toEqual(["x", "y"]);
	});

	it("apply remove takes the subtree and strips needs", () => {
		const board = new RoadmapBoard([
			make("f"),
			make("k", { parent_id: "f" }),
			make("w", { rank: 1, needs: ["f"] })
		]);
		board.apply({ kind: "remove", id: "f" });
		expect(board.cards.map((c) => c._id)).toEqual(["w"]);
		expect(board.cards[0].needs).toEqual([]);
	});

	it("reset replaces local state", () => {
		const board = new RoadmapBoard([make("a")]);
		board.reset([make("b")]);
		expect(board.cards.map((c) => c._id)).toEqual(["b"]);
	});

	it("a reload during a save is set aside, then the board reloads once the save settles", async () => {
		let answer!: (r: Response) => void;
		vi.stubGlobal("fetch", () => new Promise<Response>((r) => (answer = r)));
		invalidate.mockReset();
		const board = new RoadmapBoard([make("a", { rank: 1 }), make("b", { rank: 2 })]);

		const saving = board.save({
			kind: "move",
			id: "b",
			parent_id: null,
			stage: "backlog",
			rank: 0
		});
		// Another save's reload lands first, still without the move.
		board.reset([make("a", { rank: 1 }), make("b", { rank: 2 })]);
		expect(board.columns.backlog.map((c) => c._id)).toEqual(["b", "a"]);

		answer(new Response(null, { status: 204 }));
		await saving;
		expect(invalidate).toHaveBeenCalledWith("app:roadmap");
		vi.unstubAllGlobals();
	});

	describe("undo and redo", () => {
		const ok = () => Promise.resolve(new Response(null, { status: 204 }));
		const order = (board: RoadmapBoard) => board.columns.backlog.map((c) => c._id);

		it("undo puts a moved card back, redo moves it again", async () => {
			vi.stubGlobal("fetch", ok);
			const board = new RoadmapBoard([make("a", { rank: 1 }), make("b", { rank: 2 })]);
			await board.save({ kind: "move", id: "b", parent_id: null, stage: "backlog", rank: 0 });
			expect(order(board)).toEqual(["b", "a"]);

			await board.undo();
			expect(order(board)).toEqual(["a", "b"]);
			await board.redo();
			expect(order(board)).toEqual(["b", "a"]);
			vi.unstubAllGlobals();
		});

		it("undoes a drag from where it started, not from its live reorder", async () => {
			vi.stubGlobal("fetch", ok);
			const board = new RoadmapBoard([make("a", { rank: 1 }), make("b", { rank: 2 })]);
			const start = board.position("b")!;
			board.apply({ kind: "move", id: "b", parent_id: null, stage: "backlog", rank: 0 });
			await board.save(
				{ kind: "move", id: "b", parent_id: null, stage: "backlog", rank: 0 },
				start
			);

			await board.undo();
			expect(board.cards.find((c) => c._id === "b")?.rank).toBe(2);
			vi.unstubAllGlobals();
		});

		it("keeps the last 10 moves, and a new move clears what was undone", async () => {
			vi.stubGlobal("fetch", ok);
			const board = new RoadmapBoard([make("a", { rank: 0 })]);
			for (let i = 1; i <= 12; i++) {
				await board.save({ kind: "move", id: "a", parent_id: null, stage: "backlog", rank: i });
			}
			let undone = 0;
			while (await board.undo()) undone++;
			expect(undone).toBe(10);
			expect(board.cards[0].rank).toBe(2);

			await board.save({ kind: "move", id: "a", parent_id: null, stage: "backlog", rank: 99 });
			expect(await board.redo()).toBe(false);
			vi.unstubAllGlobals();
		});
	});
});
