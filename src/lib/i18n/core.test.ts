import { describe, expect, it } from "vitest";
import {
	formatDate,
	formatNumber,
	htmlLang,
	intlLocale,
	mergeDictionary,
	pickLocale,
	placeholders,
	translate
} from "./core";
import type { TKey } from "./dict";

describe("locale names", () => {
	it("maps to Intl and html codes", () => {
		expect(intlLocale("en")).toBe("en-US");
		expect(intlLocale("pt")).toBe("pt-BR");
		expect(htmlLang("en")).toBe("en");
		expect(htmlLang("pt")).toBe("pt-BR");
	});
});

describe("pickLocale", () => {
	it("prefers the account over an English browser", () => {
		expect(pickLocale({ account: "pt", acceptLanguage: "en-US" })).toBe("pt");
	});

	it("uses the cookie", () => {
		expect(pickLocale({ cookie: "pt" })).toBe("pt");
	});

	it("ignores an invalid cookie and falls to the browser", () => {
		expect(pickLocale({ cookie: "fr", acceptLanguage: "pt-BR" })).toBe("pt");
		expect(pickLocale({ cookie: "garbage", account: "xx" })).toBe("en");
	});

	it("takes the visitor's first supported choice by q-value", () => {
		expect(pickLocale({ acceptLanguage: "en-US,pt-BR;q=0.8" })).toBe("en");
		expect(pickLocale({ acceptLanguage: "pt;q=0.5,en;q=0.9" })).toBe("en");
	});

	it("maps pt-PT to pt", () => {
		expect(pickLocale({ acceptLanguage: "pt-PT" })).toBe("pt");
	});

	it("skips unsupported languages", () => {
		expect(pickLocale({ acceptLanguage: "fr-FR,pt;q=0.5" })).toBe("pt");
	});

	it("falls back to English", () => {
		expect(pickLocale({ acceptLanguage: "de" })).toBe("en");
		expect(pickLocale({})).toBe("en");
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

	it("ignores other-locale fixes", () => {
		const d = mergeDictionary("en", [{ key: "common.save", locale: "pt", text: "x" }]);
		expect(d["common.save"]).toBe("Save");
	});

	it("applies English fixes to English", () => {
		const d = mergeDictionary("en", [{ key: "common.save", locale: "en", text: "Keep" }]);
		expect(d["common.save"]).toBe("Keep");
	});

	it("uses repo Portuguese in pt", () => {
		expect(mergeDictionary("pt", [])["common.cancel"]).toBe("Cancelar");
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

	it("uses the plural for zero in both languages", () => {
		expect(translate(pt, "pt", "common.items", { count: 0 })).toBe("0 itens");
		expect(translate(en, "en", "common.items", { count: 0 })).toBe("0 items");
	});

	it("never matches a key inherited from Object", () => {
		expect(translate(en, "en", "constructor" as TKey)).toBe("constructor");
	});

	it("formats number params per locale", () => {
		expect(translate(pt, "pt", "common.items", { count: 1234 })).toBe("1.234 itens");
		expect(translate(en, "en", "common.items", { count: 1234 })).toBe("1,234 items");
	});

	it("returns the key when missing", () => {
		expect(translate(en, "en", "nope.key" as TKey)).toBe("nope.key");
	});
});

describe("placeholders", () => {
	it("lists unique sorted names", () => {
		expect(placeholders("Hi {name}, {count} {name}")).toEqual(["count", "name"]);
	});
});

describe("format helpers", () => {
	it("formats numbers and dates", () => {
		expect(formatNumber(1234.5, "pt")).toBe("1.234,5");
		expect(formatDate(0, "en", { timeZone: "UTC" })).toBe("1/1/1970");
		expect(formatDate(0, "pt", { timeZone: "UTC" })).toBe("01/01/1970");
	});
});
