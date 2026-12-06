import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "./default-theme";
import { DRAFT_KEY, loadDraft, saveDraft } from "./draft";

function memoryStorage(initial: Record<string, string> = {}): Storage {
	const data = new Map(Object.entries(initial));
	return {
		get length() {
			return data.size;
		},
		clear: () => data.clear(),
		getItem: (k) => data.get(k) ?? null,
		key: (i) => [...data.keys()][i] ?? null,
		removeItem: (k) => void data.delete(k),
		setItem: (k, val) => void data.set(k, val)
	};
}

describe("draft storage", () => {
	it("falls back to the default on corrupt JSON", () => {
		expect(loadDraft(memoryStorage({ [DRAFT_KEY]: "{oops" }))).toEqual(DEFAULT_THEME);
	});

	it("falls back to the default when a version is unknown", () => {
		const old = JSON.stringify({ ...DEFAULT_THEME, version: 2 });
		expect(loadDraft(memoryStorage({ [DRAFT_KEY]: old }))).toEqual(DEFAULT_THEME);
	});

	it("falls back to the default when a manual color is invalid", () => {
		const bad = { ...DEFAULT_THEME, text: { kind: "manual", css: "banana" } };
		expect(loadDraft(memoryStorage({ [DRAFT_KEY]: JSON.stringify(bad) }))).toEqual(DEFAULT_THEME);
	});

	it("falls back to the default when a key is missing", () => {
		const partial: Partial<typeof DEFAULT_THEME> = structuredClone(DEFAULT_THEME);
		delete partial.radius;
		const stored = memoryStorage({ [DRAFT_KEY]: JSON.stringify(partial) });
		expect(loadDraft(stored)).toEqual(DEFAULT_THEME);
	});

	it("falls back to the default when there is no localStorage", () => {
		const saved = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
		Object.defineProperty(globalThis, "localStorage", {
			configurable: true,
			get: () => {
				throw new ReferenceError("localStorage is not defined");
			}
		});
		try {
			expect(loadDraft()).toEqual(DEFAULT_THEME);
			expect(() => saveDraft(DEFAULT_THEME)).not.toThrow();
		} finally {
			if (saved) Object.defineProperty(globalThis, "localStorage", saved);
			else delete (globalThis as { localStorage?: Storage }).localStorage;
		}
	});

	it("falls back to the default when nothing is stored", () => {
		expect(loadDraft(memoryStorage())).toEqual(DEFAULT_THEME);
	});

	it("round-trips a saved draft", () => {
		const storage = memoryStorage();
		const theme = structuredClone(DEFAULT_THEME);
		theme.text = { kind: "manual", css: "oklch(50% 0 0)" };
		saveDraft(theme, storage);
		expect(loadDraft(storage)).toEqual(theme);
	});

	it("survives storage that throws", () => {
		const broken = {
			getItem: () => {
				throw new Error("blocked");
			},
			setItem: () => {
				throw new Error("blocked");
			}
		} as unknown as Storage;
		expect(loadDraft(broken)).toEqual(DEFAULT_THEME);
		expect(() => saveDraft(DEFAULT_THEME, broken)).not.toThrow();
	});
});
