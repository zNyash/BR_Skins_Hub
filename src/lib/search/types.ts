import type { TKey } from "$lib/i18n/dict";
import type { Translate } from "$lib/i18n/english";

export type { Translate };

/** Words the search panel shows: a dictionary key, or a key with its params. */
export type Text = TKey | { key: TKey; params: Record<string, string | number> };

/** `eq` = `key:value`; the rest are `key:word(value)`. */
export type Compare = "eq" | "before" | "after" | "over" | "under";
export type Dir = "asc" | "desc";

export type Token =
	| { kind: "text"; start: number; end: number; value: string }
	| {
			kind: "pair";
			start: number;
			end: number;
			negated: boolean;
			key: string;
			/** Everything after `key:`, quotes removed. */
			rest: string;
			/** `rest` before any `(`, split on `:`; empty when the value is quoted, so it never chains. */
			segments: string[];
			/** Inside `(…)` (the closing paren is optional); undefined without a `(`. */
			arg?: string;
	  };

/** What a filter card says about a field. */
export type CardInfo = { description: Text; example: string };

export type HasKind<T, C = void> = {
	value: string;
	label: Text;
	test: (item: T, ctx: C) => boolean;
};

/** One `has:` value, e.g. `setup` (with kinds `setup:mouse`) or `players` (with a count). */
export type HasThing<T, C = void> = HasKind<T, C> & {
	kinds?: readonly HasKind<T, C>[];
	/** Enables `has:thing(n)`: at least n. */
	count?: (item: T) => number;
};

export type Field<T, C = void> = CardInfo &
	(
		| { key: string; kind: "date" | "number"; get: (item: T) => number }
		| { key: string; kind: "text"; get: (item: T) => string | readonly string[] | undefined }
		| {
				key: string;
				kind: "enum";
				values: readonly { value: string; label: Text; test: (item: T, ctx: C) => boolean }[];
		  }
		| { key: string; kind: "has"; things: readonly HasThing<T, C>[] }
	);

export type Sort<T> = {
	key: string;
	label: Text;
	dir: Dir;
	words?: { asc: Text; desc: Text };
	compare: (a: T, b: T) => number;
};

export type ListConfig<T, C = void> = {
	/** What free text searches: property names or dot paths (`players.name`). The first is the name and counts most. */
	keys: readonly string[];
	fields: readonly Field<T, C>[];
	sorts: readonly Sort<T>[];
	defaultSort: string;
	/** The item's page, for Ctrl/Cmd+Enter on the first result. */
	href?: (item: T) => string;
	/** A list row's caption line; `text` is the query's free text, e.g. to say which old username matched. */
	caption?: (item: T, text: string, t: Translate) => string | undefined;
};

/** For `has:`, `value` is `thing` or `thing:kind`, and `count` the `(n)` when given. */
export type Filter<T, C> = {
	field: Field<T, C>;
	op: Compare;
	value: string;
	negated: boolean;
	count?: number;
};
/** `pending`: a half-typed `word(` with nothing in it yet; shown plain and not applied. */
export type TokenState = {
	start: number;
	end: number;
	status: "text" | "filter" | "invalid" | "pending";
};
export type ParsedQuery<T, C> = {
	text: string;
	filters: Filter<T, C>[];
	sort: { key: string; dir: Dir };
	/** A valid `sort:` was typed, so it wins over relevance. */
	sorted: boolean;
	tokens: TokenState[];
};
