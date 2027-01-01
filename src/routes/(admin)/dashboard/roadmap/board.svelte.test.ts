import { describe, expect, it, vi } from "vitest";
import { RoadmapBoard, type Op } from "./board.svelte";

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

	describe("editing a card before its real id arrives", () => {
		const create = { kind: "create", tempId: "temp", title: "New", stage: "ideas" } as const;
		const rename = { kind: "update", id: "temp", patch: { title: "Renamed" } } as const;

		function stubFetch() {
			const sent: string[] = [];
			let answer!: (r: Response) => void;
			vi.stubGlobal("fetch", (url: string) => {
				sent.push(url);
				if (sent.length > 1) return Promise.resolve(new Response(null, { status: 204 }));
				return new Promise<Response>((r) => (answer = r));
			});
			return { sent, answer: (r: Response) => answer(r) };
		}

		it("holds the update until the create returns, then sends it to the real id", async () => {
			const server = stubFetch();
			invalidate.mockReset();
			const board = new RoadmapBoard([]);
			const creating = board.save(create);
			const updating = board.save(rename);
			expect(board.cards[0].title).toBe("Renamed");
			expect(server.sent).toEqual(["/api/roadmap"]);
			expect(invalidate).not.toHaveBeenCalled();

			server.answer(Response.json({ id: "real" }, { status: 201 }));
			await Promise.all([creating, updating]);

			expect(server.sent).toEqual(["/api/roadmap", "/api/roadmap/real"]);
			expect(invalidate).toHaveBeenCalledTimes(1);
			// The reload swaps the ids; whoever still holds the temporary one finds the card.
			board.reset([make("real", { title: "Renamed" })]);
			expect(board.card("temp")?._id).toBe("real");
			vi.unstubAllGlobals();
		});

		it("knows the card is new until the reload brings its real id", async () => {
			const server = stubFetch();
			const board = new RoadmapBoard([make("a")]);
			const creating = board.save(create);
			expect(board.isNew("temp")).toBe(true);
			expect(board.isNew("a")).toBe(false);

			server.answer(Response.json({ id: "real" }, { status: 201 }));
			await creating;
			board.reset([make("a"), make("real")]);
			expect(board.isNew("real")).toBe(false);
			vi.unstubAllGlobals();
		});

		it.each([
			[
				"move",
				{ kind: "move", id: "temp", parent_id: null, stage: "backlog", rank: 1 },
				"/api/roadmap/real/move"
			],
			["delete", { kind: "remove", id: "temp" }, "/api/roadmap/real"],
			[
				"group",
				{ kind: "group", dragged: "temp", target: "a", tempId: "feature" },
				"/api/roadmap/real/group"
			]
		] as [string, Op, string][])("holds a %s the same way", async (_name, op, url) => {
			const server = stubFetch();
			const board = new RoadmapBoard([make("a")]);
			const creating = board.save(create);
			const changing = board.save(op);
			expect(server.sent).toEqual(["/api/roadmap"]);

			server.answer(Response.json({ id: "real" }, { status: 201 }));
			await Promise.all([creating, changing]);
			expect(server.sent).toEqual(["/api/roadmap", url]);
			vi.unstubAllGlobals();
		});

		it("undoes a move of it after its real id arrived", async () => {
			const server = stubFetch();
			const board = new RoadmapBoard([]);
			const creating = board.save(create);
			const moving = board.save({
				kind: "move",
				id: "temp",
				parent_id: null,
				stage: "backlog",
				rank: 1
			});
			server.answer(Response.json({ id: "real" }, { status: 201 }));
			await Promise.all([creating, moving]);
			board.reset([make("real", { rank: 1 })]);

			await board.undo();
			expect(board.columns.ideas.map((c) => c._id)).toEqual(["real"]);
			vi.unstubAllGlobals();
		});

		it("drops the update when the create fails", async () => {
			const server = stubFetch();
			invalidate.mockReset();
			const board = new RoadmapBoard([]);
			const creating = board.save(create);
			const updating = board.save(rename);

			server.answer(new Response("{}", { status: 500 }));
			await Promise.all([creating, updating]);

			expect(server.sent).toEqual(["/api/roadmap"]);
			expect(invalidate).toHaveBeenCalledTimes(1);
			vi.unstubAllGlobals();
		});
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
