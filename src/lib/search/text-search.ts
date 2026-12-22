import MiniSearch from "minisearch";

// Words are runs of letters or digits: `Aristia(VitorSkull Edit)2.1` → aristia, vitorskull, edit, 2, 1.
const WORD = /[^\p{L}\p{N}]+/u;
// Accents go before splitting, so a decomposed `ã` (a + mark) doesn't end the word.
const processTerm = (term: string) => term.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const tokenize = (text: string) => processTerm(text).split(WORD).filter(Boolean);

export const hasWords = (text: string) => tokenize(text).length > 0;

// A dot path walks through arrays: `players.name` collects every player's name.
function read(value: unknown, path: readonly string[]): string[] {
	if (value === undefined || value === null) return [];
	if (Array.isArray(value)) return value.flatMap((v) => read(v, path));
	if (path.length === 0) return typeof value === "object" ? [] : [String(value)];
	if (typeof value !== "object") return [];
	return read((value as Record<string, unknown>)[path[0]], path.slice(1));
}

function hits<T>(items: readonly T[], text: string, keys: readonly string[]) {
	const paths = new Map(keys.map((k) => [k, k.split(".")]));
	const index = new MiniSearch<{ id: number }>({
		fields: [...keys],
		tokenize,
		processTerm,
		extractField: (doc, field) =>
			field === "id" ? String(doc.id) : read(items[doc.id], paths.get(field) ?? []).join(" ")
	});
	index.addAll(items.map((_, id) => ({ id })));
	// Every word must match the start of a word; words of 5+ letters forgive one typo.
	return index.search(text, {
		prefix: true,
		fuzzy: (term) => (term.length >= 5 ? 1 : 0),
		combineWith: "AND",
		boost: { [keys[0]]: 3 }
	});
}

/** The items matching every word of `text`, best first. The first key is the name and counts most. */
export function searchText<T>(items: readonly T[], text: string, keys: readonly string[]): T[] {
	if (!hasWords(text)) return [...items];
	return hits(items, text, keys).map((hit) => items[hit.id as number]);
}

/** The index of the candidate matching `text` best, the first on a tie; -1 when none match. */
export function bestMatch(candidates: readonly string[], text: string): number {
	if (!hasWords(text)) return -1;
	const found = hits(
		candidates.map((value) => ({ value })),
		text,
		["value"]
	);
	if (found.length === 0) return -1;
	const top = Math.max(...found.map((h) => h.score));
	return Math.min(...found.filter((h) => h.score === top).map((h) => h.id as number));
}
