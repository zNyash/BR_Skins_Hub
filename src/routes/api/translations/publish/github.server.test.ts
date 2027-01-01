import { describe, expect, it } from "vitest";
import { githubRepo } from "./github.server";

type Reply = { status?: number; body?: unknown };

/** Answers by "METHOD path" (without the query) and keeps what was sent. */
function fakeGithub(replies: Record<string, Reply>) {
	const sent: { route: string; body: unknown; headers: Headers }[] = [];
	const fetcher = (async (url: string, init: RequestInit = {}) => {
		const path = new URL(url).pathname.replace("/repos/zNyash/BR_Skins_Hub", "");
		const route = `${init.method ?? "GET"} ${path}`;
		sent.push({
			route,
			body: init.body ? JSON.parse(init.body as string) : undefined,
			headers: new Headers(init.headers)
		});
		const reply = replies[route];
		if (!reply) throw new Error(`unexpected ${route}`);
		const { status = 200, body = {} } = reply;
		return new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
	}) as typeof fetch;
	return { sent, fetcher, routes: () => sent.map((s) => s.route) };
}

const change = { commit: "c1", tree: "t1", files: { "a.ts": "new" }, title: "T", body: "B" };
const BRANCH = "/git/refs/heads/translations/publish";
const commitReplies = {
	"POST /git/trees": { status: 201, body: { sha: "t2" } },
	"POST /git/commits": { status: 201, body: { sha: "c2" } }
};
const openPull = [{ number: 5, html_url: "https://github.com/pr/5" }];

describe("githubRepo", () => {
	it("reads files from one commit of main", async () => {
		const github = fakeGithub({
			"GET /commits/main": { body: { sha: "c1", commit: { tree: { sha: "t1" } } } },
			"GET /contents/a.ts": { body: "source" }
		});
		expect(await githubRepo("secret", github.fetcher).readMain(["a.ts"])).toEqual({
			commit: "c1",
			tree: "t1",
			files: { "a.ts": "source" }
		});
		expect(github.sent[0].headers.get("authorization")).toBe("Bearer secret");
	});

	it("creates the branch and the pull request the first time", async () => {
		const github = fakeGithub({
			...commitReplies,
			[`PATCH ${BRANCH}`]: { status: 422, body: { message: "Reference does not exist" } },
			"POST /git/refs": { status: 201 },
			"GET /pulls": { body: [] },
			"POST /pulls": { status: 201, body: { html_url: "https://github.com/pr/6" } }
		});
		expect(await githubRepo("s", github.fetcher).publish(change)).toBe("https://github.com/pr/6");
		const commit = github.sent.find((s) => s.route === "POST /git/commits");
		expect(commit?.body).toEqual({ message: "T", tree: "t2", parents: ["c1"] });
	});

	it("updates the open pull request instead of opening another", async () => {
		const github = fakeGithub({
			...commitReplies,
			[`PATCH ${BRANCH}`]: {},
			"GET /pulls": { body: openPull },
			"PATCH /pulls/5": { body: openPull[0] }
		});
		expect(await githubRepo("s", github.fetcher).publish(change)).toBe("https://github.com/pr/5");
		expect(github.routes()).not.toContain("POST /pulls");
	});

	it("closes the open pull request, and does nothing without one", async () => {
		const open = fakeGithub({ "GET /pulls": { body: openPull }, "PATCH /pulls/5": {} });
		await githubRepo("s", open.fetcher).close();
		expect(open.sent.at(-1)?.body).toEqual({ state: "closed" });

		const none = fakeGithub({ "GET /pulls": { body: [] } });
		await githubRepo("s", none.fetcher).close();
		expect(none.routes()).toEqual(["GET /pulls"]);
	});

	it("throws GitHub's reason when a call fails", async () => {
		const github = fakeGithub({
			"GET /pulls": { status: 401, body: { message: "Bad credentials" } }
		});
		await expect(githubRepo("s", github.fetcher).openPullRequest()).rejects.toThrow(
			/401.*Bad credentials/
		);
	});
});
