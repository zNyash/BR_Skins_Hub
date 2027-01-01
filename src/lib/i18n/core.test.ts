import { describe, expect, it } from "vitest";
import { mergeDictionary, pickLocale, publicDictionary, translate } from "./core";
import type { TKey } from "./dict";

describe("pickLocale", () => {
	it("prefers the account over an English browser", () => {
		expect(pickLocale({ account: "pt", acceptLanguage: "en-US" })).toBe("pt");
	});

	it("ignores an invalid cookie and falls to the browser", () => {
		expect(pickLocale({ cookie: "fr", acceptLanguage: "pt-BR" })).toBe("pt");
		expect(pickLocale({ cookie: "garbage", account: "xx" })).toBe("en");
	});

	it("takes the visitor's first supported choice by q-value", () => {
		expect(pickLocale({ acceptLanguage: "en-US,pt-BR;q=0.8" })).toBe("en");
		expect(pickLocale({ acceptLanguage: "pt;q=0.5,en;q=0.9" })).toBe("en");
	});
});

describe("mergeDictionary", () => {
	it("applies Portuguese fixes and drops unknown keys", () => {
		const d = mergeDictionary("pt", [
			{ key: "common.save", locale: "pt", text: "Salvar já" },
			{ key: "gone.key", locale: "pt", text: "x" }
		]);
		expect(d["common.save"]).toBe("Salvar já");
		expect("gone.key" in d).toBe(false);
	});
});

describe("publicDictionary", () => {
	it("is built once per repo dictionary, not on every request", () => {
		expect(mergeDictionary("pt", [])).toBe(mergeDictionary("pt", []));
		expect(publicDictionary(mergeDictionary("pt", []))).toBe(
			publicDictionary(mergeDictionary("pt", []))
		);
	});

	it("leaves out the dashboard's and the translation editor's lines", () => {
		const d = publicDictionary({
			"common.save": "Save",
			"public.players.title": "Players",
			"dashboard.title": "Dashboard",
			"translations.title": "Translations"
		});
		expect(d).toEqual({ "common.save": "Save", "public.players.title": "Players" });
	});
});

describe("translate", () => {
	const pt = mergeDictionary("pt", []);
	const en = mergeDictionary("en", []);

	it("picks plural forms", () => {
		expect(translate(en, "en", "common.items", { count: 1 })).toBe("1 item");
		expect(translate(en, "en", "common.items", { count: 3 })).toBe("3 items");
		expect(translate(pt, "pt", "common.items", { count: 1 })).toBe("1 item");
		expect(translate(pt, "pt", "common.items", { count: 3 })).toBe("3 itens");
	});

	it("never matches a key inherited from Object", () => {
		expect(translate(en, "en", "constructor" as TKey)).toBe("constructor");
	});

	it("formats number params per locale", () => {
		expect(translate(pt, "pt", "common.items", { count: 1234 })).toBe("1.234 itens");
		expect(translate(en, "en", "common.items", { count: 1234 })).toBe("1,234 items");
	});
});
