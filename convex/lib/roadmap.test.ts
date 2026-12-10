import { describe, expect, it } from "vitest";
import {
	buildBoard,
	canPlace,
	deletionPlan,
	groupPlan,
	mapArtifact,
	isReady,
	progress,
	rankBetween,
	stageChange,
	ungroupPlan,
	type Card
} from "./roadmap";

const make = (_id: string, fields: Partial<Card> = {}): Card => ({
	_id,
	title: _id,
	stage: "backlog",
	rank: 0,
	...fields
});

// F (backlog) holds parts P1 (cards a, b, c) and P2 (cards d, e); L is a loose idea.
const board = (): Card[] => [
	make("F", { rank: 1 }),
	make("P1", { parent_id: "F", rank: 1 }),
	make("a", { parent_id: "P1", rank: 1, done: true }),
	make("b", { parent_id: "P1", rank: 2 }),
	make("c", { parent_id: "P1", rank: 3 }),
	make("P2", { parent_id: "F", rank: 2 }),
	make("d", { parent_id: "P2", rank: 1, done: true }),
	make("e", { parent_id: "P2", rank: 2 }),
	make("L", { stage: "ideas", rank: 5 }),
	make("M", { stage: "ideas", rank: 6 }),
	make("G", { rank: 2 }),
	make("g1", { parent_id: "G", rank: 1 })
];

describe("canPlace", () => {
	it("a loose card can go into a top card", () => {
		expect(canPlace(board(), "L", "G")).toBe(true);
	});

	it("a top card holding parts can't go into anything", () => {
		expect(canPlace(board(), "F", "G")).toBe(false);
	});

	it("a card can't go into itself or into its own child", () => {
		expect(canPlace(board(), "G", "G")).toBe(false);
		expect(canPlace(board(), "F", "P1")).toBe(false);
	});

	it("a card can't go below the third level", () => {
		expect(canPlace(board(), "L", "a")).toBe(false);
		expect(canPlace(board(), "L", "P1")).toBe(true);
	});

	it("null parent is always OK", () => {
		expect(canPlace(board(), "a", null)).toBe(true);
	});
});

describe("rankBetween", () => {
	it("works with missing and present neighbours", () => {
		expect(rankBetween(null, null)).toBe(0);
		expect(rankBetween(null, 4)).toBe(3);
		expect(rankBetween(4, null)).toBe(5);
		expect(rankBetween(2, 4)).toBe(3);
	});

	it("nudges past equal neighbours", () => {
		expect(rankBetween(2, 2)).toBe(2.5);
	});
});

describe("groupPlan", () => {
	it("loose onto loose makes a new feature in the target's place", () => {
		expect(groupPlan(board(), "M", "L")).toEqual({
			kind: "new",
			stage: "ideas",
			rank: 5,
			children: ["L", "M"]
		});
	});

	it("loose onto a feature appends", () => {
		expect(groupPlan(board(), "L", "G")).toEqual({ kind: "append", parent: "G" });
	});

	it("a feature with parts onto a feature is refused", () => {
		expect(groupPlan(board(), "F", "G")).toBeNull();
	});

	it("a feature with plain cards onto a feature becomes a part", () => {
		expect(groupPlan(board(), "G", "F")).toEqual({ kind: "append", parent: "F" });
	});

	it("a card onto itself is refused", () => {
		expect(groupPlan(board(), "L", "L")).toBeNull();
	});
});

describe("ungroupPlan", () => {
	it("lifts the children right after the feature, in order, and removes it", () => {
		const cards = [...board(), make("H", { rank: 3 })];
		const plan = ungroupPlan(cards, "G");
		expect(plan.remove).toBe("G");
		expect(plan.moves.map((m) => m.id)).toEqual(["g1"]);
		expect(plan.moves[0]).toMatchObject({ parent_id: null, stage: "backlog" });
		expect(plan.moves[0].rank).toBeGreaterThan(2);
		expect(plan.moves[0].rank).toBeLessThan(3);
	});

	it("children of a shipped feature land in shipped", () => {
		const cards = board().map((c) => (c._id === "G" ? { ...c, stage: "shipped" as const } : c));
		expect(ungroupPlan(cards, "G").moves[0].stage).toBe("shipped");
	});

	it("strips Needs links to the removed feature", () => {
		const cards = [...board(), make("W", { needs: ["G", "F"] })];
		expect(ungroupPlan(cards, "G").stripNeeds).toEqual([{ id: "W", needs: ["F"] }]);
	});

	it("a part's children move up into its feature", () => {
		const plan = ungroupPlan(board(), "P2");
		expect(plan.moves.map((m) => [m.id, m.parent_id])).toEqual([
			["d", "F"],
			["e", "F"]
		]);
	});
});

describe("deletionPlan", () => {
	it("removes the whole subtree and strips it from every other card's needs", () => {
		const cards = [...board(), make("W", { needs: ["F", "P2", "G"] })];
		const plan = deletionPlan(cards, "F");
		expect([...plan.remove].sort()).toEqual(["F", "P1", "P2", "a", "b", "c", "d", "e"]);
		expect(plan.stripNeeds).toEqual([{ id: "W", needs: ["G"] }]);
	});
});

describe("progress", () => {
	it("counts leaf cards and parts", () => {
		expect(progress(board(), "F")).toEqual({ done: 2, total: 5, parts: 2 });
	});
});

describe("isReady", () => {
	it("follows a needed card to its top-level card", () => {
		// A needs P1, which is a part of F.
		const cards = [...board(), make("A", { needs: ["P1"] })];
		expect(isReady(cards, "A")).toBe(false);
		const shipped = cards.map((c) => (c._id === "F" ? { ...c, stage: "shipped" as const } : c));
		expect(isReady(shipped, "A")).toBe(true);
	});

	it("a card with no needs, or needs that no longer exist, is ready", () => {
		expect(isReady([make("A")], "A")).toBe(true);
		expect(isReady([make("A", { needs: ["gone"] })], "A")).toBe(true);
	});
});

describe("stageChange", () => {
	it("stamps shipped_at only for shipped", () => {
		expect(stageChange("shipped", 10)).toEqual({ stage: "shipped", shipped_at: 10 });
		expect(stageChange("backlog", 10)).toEqual({ stage: "backlog", shipped_at: undefined });
	});
});

describe("buildBoard", () => {
	it("puts top-level cards in their columns by rank, children nested by rank", () => {
		const cards = [...board(), make("Z", { rank: 0 })];
		const columns = buildBoard(cards);
		expect(columns.backlog.map((c) => c._id)).toEqual(["Z", "F", "G"]);
		expect(columns.ideas.map((c) => c._id)).toEqual(["L", "M"]);
		expect(columns.backlog[1].children.map((c) => c._id)).toEqual(["P1", "P2"]);
		expect(columns.backlog[1].children[0].children.map((c) => c._id)).toEqual(["a", "b", "c"]);
		expect(columns.planning).toEqual([]);
	});
});

describe("mapArtifact", () => {
	const feature = (stage: string, rank: number, extra: Record<string, unknown> = {}) => ({
		title: `F ${stage} ${rank}`,
		summary: "",
		stage,
		rank,
		priority: "high",
		size: "L",
		spec: "",
		plan: "",
		pr: "",
		shippedAt: null,
		createdAt: "2026-12-10",
		...extra
	});
	const item = (extra: Record<string, unknown> = {}) => ({
		title: "Item",
		notes: "",
		status: "todo",
		rank: 0,
		doneAt: null,
		createdAt: "2026-12-10",
		...extra
	});

	it("maps stages: now→building, next→top of backlog, later→backlog after, idea→ideas", () => {
		const rows = mapArtifact(
			{
				later: feature("later", 1),
				next: feature("next", 9),
				now: feature("now", 0),
				idea: feature("idea", 0),
				gone: feature("shipped", 0, { shippedAt: "2026-12-01" })
			},
			{}
		);
		const backlog = rows
			.filter((r) => r.card.stage === "backlog")
			.sort((a, b) => a.card.rank - b.card.rank);
		expect(backlog.map((r) => r.key)).toEqual(["next", "later"]);
		expect(rows.find((r) => r.key === "now")?.card.stage).toBe("building");
		expect(rows.find((r) => r.key === "idea")?.card.stage).toBe("ideas");
		const gone = rows.find((r) => r.key === "gone")!.card;
		expect(gone.stage).toBe("shipped");
		expect(gone.shipped_at).toBe(Date.parse("2026-12-01"));
	});

	it("feature items become children in order and keep done", () => {
		const rows = mapArtifact(
			{ f: feature("later", 0) },
			{
				b: item({ feature: "f", rank: 2, title: "B" }),
				a: item({ feature: "f", rank: 1, title: "A", status: "done", doneAt: "2026-12-05" })
			}
		);
		const kids = rows.filter((r) => r.parent === "f").sort((x, y) => x.card.rank - y.card.rank);
		expect(kids.map((r) => r.card.title)).toEqual(["A", "B"]);
		expect(kids[0].card).toMatchObject({ done: true, done_at: Date.parse("2026-12-05") });
	});

	it("inbox items become loose ideas; loose done items become shipped cards", () => {
		const rows = mapArtifact(
			{},
			{
				inbox: item({ feature: null, title: "Loose" }),
				old: item({ status: "done", doneAt: "2026-11-15", title: "Old" })
			}
		);
		expect(rows.find((r) => r.key === "inbox")?.card.stage).toBe("ideas");
		expect(rows.find((r) => r.key === "inbox")?.parent).toBeUndefined();
		expect(rows.find((r) => r.key === "old")?.card).toMatchObject({
			stage: "shipped",
			shipped_at: Date.parse("2026-11-15")
		});
	});

	it("folds `why` into empty notes and drops priority and the old estimates", () => {
		const [row] = mapArtifact(
			{},
			{ x: item({ why: "visible bug", priority: "high", tokens: "M" }) }
		);
		expect(row.card.notes).toBe("visible bug");
		expect(row.card).not.toHaveProperty("priority");
		expect(row.card).not.toHaveProperty("tokens");
	});

	it("keeps size, spec, plan and a numeric PR", () => {
		const [row] = mapArtifact(
			{ f: feature("later", 0, { size: "XL", spec: "s.md", plan: "p.md", pr: "#31" }) },
			{}
		);
		expect(row.card).toMatchObject({ size: "XL", spec: "s.md", plan: "p.md", pr: 31 });
	});
});
