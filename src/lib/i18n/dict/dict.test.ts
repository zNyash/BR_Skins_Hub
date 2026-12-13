import { describe, expect, it } from "vitest";
import { placeholders } from "../core";
import { en, pt } from "./index";

describe("dictionaries", () => {
	const keys = Object.keys(en) as (keyof typeof en)[];

	it("has a Portuguese line for every English key", () => {
		const missing = keys.filter((k) => !pt[k]?.trim());
		expect(missing).toEqual([]);
	});

	it("keeps placeholders equal", () => {
		const bad = keys.filter(
			(k) => placeholders(en[k].text).join() !== placeholders(pt[k] ?? "").join()
		);
		expect(bad).toEqual([]);
	});

	it("has no Portuguese line without an English key", () => {
		const extra = Object.keys(pt).filter((k) => !(k in en));
		expect(extra).toEqual([]);
	});

	it("gives every entry a note", () => {
		expect(keys.filter((k) => !en[k].note.trim())).toEqual([]);
	});
});
