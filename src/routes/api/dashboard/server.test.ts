import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { GET as getLists } from "./lists/+server";
import { GET as getPlayer } from "./players/[id]/+server";
import { GET as getSkin } from "./skins/[id]/+server";

type Query = Parameters<typeof getFunctionName>[0];
const { queryAsServer, cachedQuery } = vi.hoisted(() => ({
	queryAsServer: vi.fn(),
	cachedQuery: vi.fn()
}));
vi.mock("$lib/server/convex", () => ({ queryAsServer }));
vi.mock("$lib/server/cache", () => ({ cachedQuery }));

type User = { osu_id: number; role: string | null; translator: boolean };
const moderator: User = { osu_id: 7, role: "moderator", translator: false };
const get = (route: unknown, user?: User) =>
	(route as (event: unknown) => Promise<Response>)({
		locals: { user, dict: {} },
		params: { id: "x1" }
	});

/** What each Convex query answers, by name. */
let answers: Record<string, unknown>;
beforeEach(() => {
	answers = {
		"dashboard:lists": { players: [{ _id: "p1" }], skins: [{ _id: "s1", players: [] }] },
		"dashboard:player": { player: { _id: "p1" }, skins: [] },
		"dashboard:skin": { _id: "s1", players: [] },
		"setupLinks:ignoredModels": [{ model: "x" }],
		"players:viewCounts": [{ id: "p1", count: 5 }],
		"skins:downloadCounts": [{ id: "s1", count: 3 }]
	};
	for (const mock of [queryAsServer, cachedQuery])
		mock.mockReset().mockImplementation(async (fn: Query) => answers[getFunctionName(fn)]);
});

describe.each([
	["lists", getLists],
	["players/[id]", getPlayer],
	["skins/[id]", getSkin]
])("GET /api/dashboard/%s", (_name, route) => {
	it.each([
		["no session", undefined, 401],
		["no role", { ...moderator, role: null }, 403],
		["a Translator with no role", { ...moderator, role: null, translator: true }, 403]
	])("turns away %s without reading anything", async (_who, user, status) => {
		await expect(async () => await get(route, user)).rejects.toMatchObject({ status });
		expect(queryAsServer).not.toHaveBeenCalled();
	});

	it("is never kept by the browser's own cache", async () => {
		const response = await get(route, moderator);
		expect(response.headers.get("cache-control")).toBe("private, no-store");
	});
});

describe("the dashboard's answers", () => {
	it("lists add views, downloads and the ignored models", async () => {
		const lists = await (await get(getLists, moderator)).json();
		expect(lists.players[0].views).toBe(5);
		expect(lists.skins[0].download_count).toBe(3);
		expect(lists.ignored_models).toEqual([{ model: "x" }]);
	});

	it("one skin comes with its downloads", async () => {
		expect((await (await get(getSkin, moderator)).json()).download_count).toBe(3);
	});

	it("a player or skin that's gone is a 404", async () => {
		answers["dashboard:player"] = answers["dashboard:skin"] = null;
		await expect(get(getPlayer, moderator)).rejects.toMatchObject({ status: 404 });
		await expect(get(getSkin, moderator)).rejects.toMatchObject({ status: 404 });
	});
});
