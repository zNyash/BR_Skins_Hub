import type { Locale, Override } from "$lib/i18n/core";
import { areaOf, type Area } from "$lib/i18n/dict";
import { readLines, replaceLine } from "$lib/i18n/dictionary-file";
import { fixState, type Dicts, type Fix } from "$lib/i18n/fix-state";
import type { PullRequestRepo } from "./github.server";

export type PublishResult = {
	/** The pull request, or null when there was nothing to send. */
	url: string | null;
	sent: Override[];
	/** Fixes left out because main changed their line. */
	skipped: number;
};

type SentLine = Fix & { before: string };

const filePath = (locale: Locale, area: Area) => `src/lib/i18n/dict/${locale}/${area}.ts`;

// GitHub refuses descriptions past 65,536 characters.
const MAX_DIFF_LENGTH = 60_000;

function dictsFrom(files: Record<string, string>, areas: Area[]): Dicts {
	const linesOf = (locale: Locale) =>
		areas.flatMap((area) => [...readLines(files[filePath(locale, area)])]);
	return {
		en: Object.fromEntries(linesOf("en").map(([key, text]) => [key, { text }])),
		pt: Object.fromEntries(linesOf("pt"))
	};
}

const diffLines = (sign: string, text: string) =>
	text
		.split("\n")
		.map((line) => `${sign} ${line}`)
		.join("\n");

/** In a code block, so nothing a translator wrote can mention people or add links. */
function describe(lines: SentLine[]): string {
	let diff = lines
		.map(
			({ key, locale, before, text }) =>
				`# ${key} (${locale})\n${diffLines("-", before)}\n${diffLines("+", text)}`
		)
		.join("\n\n");
	if (diff.length > MAX_DIFF_LENGTH) {
		diff = `${diff.slice(0, MAX_DIFF_LENGTH)}\n… the rest is in the changed files`;
	}
	// A fence longer than any run of backticks inside can't be closed from inside.
	const longestRun = Math.max(3, ...[...diff.matchAll(/`+/g)].map(([run]) => run.length));
	const fence = "`".repeat(longestRun + 1);
	return `Fixes made on the dashboard's Translations page. Merging this puts them live.\n\n${fence}diff\n${diff}\n${fence}`;
}

/**
 * Puts the waiting fixes in the pull request, checked against main, which can be ahead of this
 * build. Each call rebuilds the pull request from main.
 */
export async function publishFixes(fixes: Fix[], repo: PullRequestRepo): Promise<PublishResult> {
	const waiting = fixes.filter((fix) => fixState(fix) === "waiting");
	const areas = [...new Set(waiting.map((fix) => areaOf(fix.key)!))];
	if (!areas.length) {
		await repo.close();
		return { url: null, sent: [], skipped: 0 };
	}

	const main = await repo.readMain(
		areas.flatMap((area) => [filePath("en", area), filePath("pt", area)])
	);
	const dicts = dictsFrom(main.files, areas);

	const files: Record<string, string> = {};
	const sent: SentLine[] = [];
	let skipped = 0;
	for (const fix of waiting) {
		const state = fixState(fix, dicts);
		if (state === "live") continue;
		const path = filePath(fix.locale, areaOf(fix.key)!);
		const edited =
			state === "waiting" ? replaceLine(files[path] ?? main.files[path], fix.key, fix.text) : null;
		if (edited === null) {
			skipped++;
			continue;
		}
		files[path] = edited;
		const before = fix.locale === "en" ? dicts.en[fix.key].text : (dicts.pt[fix.key] ?? "");
		sent.push({ ...fix, before });
	}

	if (!sent.length) {
		await repo.close();
		return { url: null, sent: [], skipped };
	}

	const count = sent.length === 1 ? "1 line" : `${sent.length} lines`;
	const url = await repo.publish({
		...main,
		files,
		title: `fix(i18n): translation fixes (${count})`,
		body: describe(sent)
	});
	return { url, sent: sent.map(({ key, locale, text }) => ({ key, locale, text })), skipped };
}
