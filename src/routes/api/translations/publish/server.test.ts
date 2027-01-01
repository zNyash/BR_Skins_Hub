import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "$env/dynamic/private";
import { GET, POST } from "./+server";

const mocks = vi.hoisted(() => ({
	queryAsServer: vi.fn(async () => []),
	mutateAsServer: vi.fn(async () => null),
	publishFixes: vi.fn(),
	openPullRequest: vi.fn()
}));
vi.mock("$lib/server/convex", () => mocks);
// The real one decides by the token; only its calls to GitHub are faked.
vi.mock("$lib/server/github", async (importOriginal) => {
	const { publishRepo } = await importOriginal<typeof import("$lib/server/github")>();
	return {
		publishRepo: () => publishRepo() && { openPullRequest: mocks.openPullRequest }
	};
});
vi.mock("$lib/server/publish-translations", () => ({ publishFixes: mocks.publishFixes }));

const post = (user: object = { osu_id: 1, role: "owner", translator: false }) =>
	POST({ locals: { user } } as never);
const sent = [{ key: "a.b", locale: "pt", text: "Oi" }];

beforeEach(() => {
	vi.clearAllMocks();
	env.GITHUB_PUBLISH_TOKEN = "token";
	mocks.publishFixes.mockResolvedValue({ url: "https://github.com/pr/1", sent, skipped: 2 });
});

describe("POST /api/translations/publish", () => {
	it("publishes, then marks what went in", async () => {
		const response = await post();
		expect(await response.json()).toEqual({
			url: "https://github.com/pr/1",
			sent: 1,
			skipped: 2
		});
		expect(mocks.mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			sent,
			actor_osu_id: 1
		});
	});

	it("isn't for Translators", async () => {
		const translator = { osu_id: 2, role: null, translator: true };
		await expect(post(translator)).rejects.toMatchObject({ status: 403 });
		expect(mocks.publishFixes).not.toHaveBeenCalled();
	});

	it("says so where there's no token", async () => {
		delete env.GITHUB_PUBLISH_TOKEN;
		await expect(post()).rejects.toMatchObject({ status: 503 });
		expect(mocks.publishFixes).not.toHaveBeenCalled();
	});

	it("marks nothing when GitHub fails", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		mocks.publishFixes.mockRejectedValue(new Error("GitHub 401"));
		await expect(post()).rejects.toMatchObject({ status: 502 });
		expect(mocks.mutateAsServer).not.toHaveBeenCalled();
		expect(log).toHaveBeenCalledOnce();
		log.mockRestore();
	});
});

describe("GET /api/translations/publish", () => {
	const get = (user: object = { osu_id: 1, role: "owner", translator: false }) =>
		GET({ locals: { user } } as never);

	it("gives the open pull request's link", async () => {
		mocks.openPullRequest.mockResolvedValue("https://github.com/pr/1");
		expect(await (await get()).json()).toEqual({
			available: true,
			url: "https://github.com/pr/1"
		});
	});

	it("isn't available without a token", async () => {
		delete env.GITHUB_PUBLISH_TOKEN;
		expect(await (await get()).json()).toEqual({ available: false, url: null });
	});

	it("still lets the Owner try when GitHub can't be reached", async () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		mocks.openPullRequest.mockRejectedValue(new Error("GitHub 500"));
		expect(await (await get()).json()).toEqual({ available: true, url: null });
		log.mockRestore();
	});

	it("isn't for Translators", async () => {
		const translator = { osu_id: 2, role: null, translator: true };
		await expect(get(translator)).rejects.toMatchObject({ status: 403 });
	});
});
