import Fuse from "fuse.js";
import { dateRange } from "./parse";
import type { Filter, ListConfig, ParsedQuery } from "./types";

function matches<T, C>({ field, op, value, count }: Filter<T, C>, item: T, ctx: C): boolean {
	if (field.kind === "enum") {
		return field.values.find((v) => v.value === value)?.test(item, ctx) ?? false;
	}
	if (field.kind === "has") {
		const [thingKey, kindKey] = value.split(":");
		const thing = field.things.find((t) => t.value === thingKey);
		if (!thing) return false;
		if (count !== undefined) return (thing.count?.(item) ?? 0) >= count;
		if (kindKey === undefined) return thing.test(item);
		return thing.kinds?.find((k) => k.value === kindKey)?.test(item) ?? false;
	}
	if (field.kind === "text") {
		const got = field.get(item);
		const needle = value.toLowerCase();
		const list = got === undefined ? [] : typeof got === "string" ? [got] : got;
		return list.some((v) => v.toLowerCase().includes(needle));
	}
	const actual = field.get(item);
	if (field.kind === "number") {
		const n = Number(value);
		return op === "over" ? actual > n : op === "under" ? actual < n : actual === n;
	}
	const range = dateRange(value);
	if (!range) return false;
	const [start, end] = range;
	if (op === "after") return actual >= end;
	if (op === "before") return actual < start;
	return actual >= start && actual < end;
}

export function applyQuery<T, C>(
	items: readonly T[],
	r: ParsedQuery<T, C>,
	config: ListConfig<T, C>,
	ctx: C
): T[] {
	let result = items.filter((item) => r.filters.every((f) => matches(f, item, ctx) !== f.negated));
	if (r.text) {
		const fuse = new Fuse(result, { keys: config.keys, threshold: config.threshold ?? 0.4 });
		result = fuse.search(r.text).map((hit) => hit.item);
	}
	const sort = config.sorts.find((s) => s.key === r.sort.key);
	if (!sort) return result;
	const sign = r.sort.dir === "asc" ? 1 : -1;
	// Array.prototype.sort is stable, so ties keep the Fuse relevance order.
	return result.sort((a, b) => sign * sort.compare(a, b));
}
