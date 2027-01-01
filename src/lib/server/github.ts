import { env } from "$env/dynamic/private";

// The pull request the Translations page publishes to, through GitHub's REST API.

const REPO_API = "https://api.github.com/repos/zNyash/BR_Skins_Hub";
const OWNER = "zNyash";
const BASE_BRANCH = "main";
const PUBLISH_BRANCH = "translations/publish";
const TIMEOUT_MS = 20_000;

/** Files as they are in one commit of main, keyed by path. */
export type MainFiles = { commit: string; tree: string; files: Record<string, string> };

/** New contents for some files, on top of the commit they were read from. */
export type Change = MainFiles & { title: string; body: string };

export interface PullRequestRepo {
	readMain(paths: string[]): Promise<MainFiles>;
	/** The open pull request's link. */
	openPullRequest(): Promise<string | null>;
	/** Replaces what the pull request holds, opening it if needed. Returns its link. */
	publish(change: Change): Promise<string>;
	/** Closes the pull request, if one is open. */
	close(): Promise<void>;
}

class GithubError extends Error {
	constructor(
		readonly status: number,
		route: string,
		reason: string
	) {
		super(`GitHub ${status} for ${route}: ${reason}`);
		this.name = "GithubError";
	}
}

/**
 * Null without GITHUB_PUBLISH_TOKEN, which only production has: a dev database's fixes must never
 * reach the real repo.
 */
export function publishRepo(): PullRequestRepo | null {
	return env.GITHUB_PUBLISH_TOKEN ? githubRepo(env.GITHUB_PUBLISH_TOKEN) : null;
}

type PullRequest = { number: number; html_url: string };

export function githubRepo(token: string, fetcher: typeof fetch = fetch): PullRequestRepo {
	async function call(method: string, path: string, body?: unknown, accept = "json") {
		const response = await fetcher(REPO_API + path, {
			method,
			headers: {
				Accept: `application/vnd.github.${accept}`,
				Authorization: `Bearer ${token}`,
				"User-Agent": "br-skins-hub",
				"X-GitHub-Api-Version": "2022-11-28"
			},
			body: body === undefined ? undefined : JSON.stringify(body),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (!response.ok) {
			const reason = (await response.json().catch(() => null))?.message ?? "no reason given";
			throw new GithubError(response.status, `${method} ${path}`, reason);
		}
		return response;
	}

	async function callJson<T>(method: string, path: string, body?: unknown): Promise<T> {
		return (await call(method, path, body)).json();
	}

	async function findOpenPull(): Promise<PullRequest | undefined> {
		const query = new URLSearchParams({
			state: "open",
			base: BASE_BRANCH,
			head: `${OWNER}:${PUBLISH_BRANCH}`
		});
		const pulls = await callJson<PullRequest[]>("GET", `/pulls?${query}`);
		return pulls[0];
	}

	async function pointBranchAt(sha: string) {
		try {
			await call("PATCH", `/git/refs/heads/${PUBLISH_BRANCH}`, { sha, force: true });
		} catch (e) {
			// GitHub's answer for a branch that doesn't exist: the first publish, or deleted on merge.
			const missing = e instanceof GithubError && (e.status === 422 || e.status === 404);
			if (!missing) throw e;
			await call("POST", "/git/refs", { ref: `refs/heads/${PUBLISH_BRANCH}`, sha });
		}
	}

	return {
		async readMain(paths) {
			const head = await callJson<{ sha: string; commit: { tree: { sha: string } } }>(
				"GET",
				`/commits/${BASE_BRANCH}`
			);
			const contents = await Promise.all(
				paths.map(async (path) => {
					const file = await call("GET", `/contents/${path}?ref=${head.sha}`, undefined, "raw");
					return [path, await file.text()];
				})
			);
			return {
				commit: head.sha,
				tree: head.commit.tree.sha,
				files: Object.fromEntries(contents)
			};
		},

		async openPullRequest() {
			return (await findOpenPull())?.html_url ?? null;
		},

		async publish({ commit, tree, files, title, body }) {
			const newTree = await callJson<{ sha: string }>("POST", "/git/trees", {
				base_tree: tree,
				tree: Object.entries(files).map(([path, content]) => ({
					path,
					mode: "100644",
					type: "blob",
					content
				}))
			});
			const newCommit = await callJson<{ sha: string }>("POST", "/git/commits", {
				message: title,
				tree: newTree.sha,
				parents: [commit]
			});
			await pointBranchAt(newCommit.sha);

			const open = await findOpenPull();
			const pull = open
				? await callJson<PullRequest>("PATCH", `/pulls/${open.number}`, { title, body })
				: await callJson<PullRequest>("POST", "/pulls", {
						title,
						body,
						head: PUBLISH_BRANCH,
						base: BASE_BRANCH
					});
			return pull.html_url;
		},

		async close() {
			const open = await findOpenPull();
			if (open) await call("PATCH", `/pulls/${open.number}`, { state: "closed" });
		}
	};
}
