import { describe, expect, it } from "vitest";
import { mergeDictionary, translate } from "$lib/i18n/core";
import { english, type Translate } from "$lib/i18n/english";
import { othersTitle, skinMeta, viewsLabel } from "./skin-card-meta";

const JUL_2026 = new Date(2026, 6, 15).getTime();
const JAN_2025 = new Date(2025, 0, 10).getTime();
const ptDict = mergeDictionary("pt", []);
const portuguese: Translate = (key, params) => translate(ptDict, "pt", key, params);

describe("skinMeta", () => {
	it("shows the author and the month it last changed", () => {
		expect(skinMeta({ author: "nyash", updated_at: JUL_2026, _creationTime: JAN_2025 }, "en")).toBe(
			"nyash · Jul 2026"
		);
	});

	it("falls back to the creation month, and to no author", () => {
		expect(skinMeta({ _creationTime: JUL_2026 }, "en")).toBe("Jul 2026");
		expect(skinMeta({ _creationTime: JUL_2026 }, "pt")).toBe("jul. de 2026");
	});

	it("names the other players in the tooltip", () => {
		expect(othersTitle(["a", "b"], english)).toBe("Also used by a, b");
		expect(othersTitle(["a", "b"], portuguese)).toBe("Também usada por a, b");
	});
});

describe("viewsLabel", () => {
	it("counts profile views, or nothing at zero", () => {
		expect(viewsLabel(1234, english)).toBe("1,234 profile views");
		expect(viewsLabel(1, english)).toBe("1 profile view");
		expect(viewsLabel(1234, portuguese)).toBe("1.234 visualizações do perfil");
		expect(viewsLabel(0, english)).toBeNull();
		expect(viewsLabel(undefined, english)).toBeNull();
	});
});
