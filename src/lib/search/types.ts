import type { IFuseOptions } from "fuse.js";

export type Op = ":" | ">" | "<" | ">=" | "<=";
export type Dir = "asc" | "desc";

export type Token =
	| { kind: "text"; start: number; end: number; value: string }
	| {
			kind: "pair";
			start: number;
			end: number;
			negated: boolean;
			key: string;
			op: Op;
			value: string;
	  };

export type Field<T, C = void> =
	| { key: string; kind: "date" | "number"; get: (item: T) => number }
	| { key: string; kind: "text"; get: (item: T) => string | readonly string[] | undefined }
	| {
			key: string;
			kind: "enum";
			values: readonly { value: string; label: string; test: (item: T, ctx: C) => boolean }[];
	  };

export type Sort<T> = {
	key: string;
	label: string;
	dir: Dir;
	/** Suggestion captions per direction, e.g. { asc: "A–Z", desc: "Z–A" }. */
	words?: { asc: string; desc: string };
	compare: (a: T, b: T) => number;
};

export type ListConfig<T, C = void> = {
	keys: IFuseOptions<T>["keys"];
	threshold?: number;
	fields: readonly Field<T, C>[];
	sorts: readonly Sort<T>[];
	defaultSort: string;
	href?: (item: T) => string;
	/** For the Items suggestions: the row's name, picture and caption line. */
	label?: (item: T) => string;
	image?: (item: T) => { src: string | undefined; shape: "avatar" | "thumb" };
	/** `text` is the query's free text, e.g. to say which old username matched. */
	caption?: (item: T, text: string) => string | undefined;
	/** The Items group heading, e.g. "Players". */
	itemsHeading?: string;
};

export type Filter<T, C> = { field: Field<T, C>; op: Op; value: string; negated: boolean };
export type TokenState = { start: number; end: number; status: "text" | "filter" | "invalid" };
export type ParsedQuery<T, C> = {
	text: string;
	filters: Filter<T, C>[];
	sort: { key: string; dir: Dir };
	tokens: TokenState[];
};
