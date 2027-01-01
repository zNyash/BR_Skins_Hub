import { describe, expect, it, vi } from "vitest";
import type { Fix } from "$lib/i18n/fix-state";
import type { PullRequestRepo } from "./github.server";
import { publishFixes } from "./publish-translations.server";

const sources = import.meta.glob<string>("/src/lib/i18n/dict/{en,pt}/*.ts", {
	query: "?raw",
	import: "default",
	eager: true
});
const PT_COMMON = "src/lib/i18n/dict/pt/common.ts";
const saveLine = '"common.save": "Salvar"';

function fakeRepo(edit = (source: string) => source) {
	return {
		readMain: vi.fn(async (paths: string[]) => ({
			commit: "c1",
			tree: "t1",
			files: Object.fromEntries(paths.map((p) => [p, edit(sources[`/${p}`])]))
		})),
		openPullRequest: vi.fn(async () => null),
		publish: vi.fn(async () => "https://github.com/pr/1"),
		close: vi.fn(async () => {})
	} satisfies PullRequestRepo;
}
const fix = (over: Partial<Fix> = {}): Fix => ({
	key: "common.save",
	locale: "pt",
	text: "Guardar",
	base_en: "Save",
	base_pt: "Salvar",
	...over
});
const sentChange = (repo: ReturnType<typeof fakeRepo>) =>
	(repo.publish.mock.calls as unknown as [Parameters<PullRequestRepo["publish"]>[0]][])[0][0];

describe("publishFixes", () => {
	it("sends only the files that changed, with only that line changed", async () => {
		const repo = fakeRepo();
		const result = await publishFixes([fix()], repo);
		expect(result).toEqual({
			url: "https://github.com/pr/1",
			sent: [{ key: "common.save", locale: "pt", text: "Guardar" }],
			skipped: 0
		});
		expect(sentChange(repo).files).toEqual({
			[PT_COMMON]: sources[`/${PT_COMMON}`].replace(saveLine, '"common.save": "Guardar"')
		});
	});

	it("skips a line main changed since the fix", async () => {
		const repo = fakeRepo((s) => s.replace(saveLine, '"common.save": "Gravar"'));
		const result = await publishFixes([fix()], repo);
		expect(result).toEqual({ url: null, sent: [], skipped: 1 });
		expect(repo.publish).not.toHaveBeenCalled();
	});

	it("closes the pull request when nothing is left to send", async () => {
		const merged = fakeRepo((s) => s.replace(saveLine, '"common.save": "Guardar"'));
		expect(await publishFixes([fix()], merged)).toEqual({ url: null, sent: [], skipped: 0 });
		expect(merged.close).toHaveBeenCalledOnce();

		const empty = fakeRepo();
		await publishFixes([], empty);
		expect(empty.close).toHaveBeenCalledOnce();
	});

	it("keeps a fix's backticks and @names inside the description's code block", async () => {
		const repo = fakeRepo();
		await publishFixes([fix({ text: "oi\n```\n@someone" })], repo);
		const { body } = sentChange(repo);
		const block = body.match(/^(`{4,})diff\n([\s\S]*?)\n\1$/m);
		expect(block?.[2]).toContain("+ ```\n+ @someone");
	});

	it("keeps the description under GitHub's limit", async () => {
		const repo = fakeRepo();
		await publishFixes([fix({ text: "x".repeat(70_000) })], repo);
		expect(sentChange(repo).body.length).toBeLessThan(65_536);
	});
});
