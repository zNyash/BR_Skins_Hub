import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import type { DatedUpdate } from "$lib/changelog/types";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import UpdateEntry from "./update-entry.svelte";

const update: DatedUpdate = {
	date: "2026-12-20",
	title: {
		en: "Make your page yours",
		pt: "Deixa sua página com a sua cara"
	},
	lines: [
		{
			text: {
				en: "Build your own color theme.",
				pt: "Monte seu próprio tema de cores."
			},
			link: {
				href: "https://example.com/themes",
				label: {
					en: "Read about themes",
					pt: "Saiba mais sobre temas"
				}
			}
		}
	],
	under_the_hood: [
		{
			text: {
				en: "Settings open in a window.",
				pt: "As configurações abrem em uma janela."
			}
		}
	],
	image: {
		src: "/changelog-images/2026-12-20.webp",
		width: 1344,
		height: 840,
		alt: {
			en: "Theme editor preview",
			pt: "Prévia do editor de temas"
		}
	}
};

afterEach(() => vi.restoreAllMocks());

describe("UpdateEntry", () => {
	it("shows the date anchor, heading and time", async () => {
		Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });
		render(UpdateEntry, { update });

		const article = page.getByRole("article").element();
		expect(article.id).toBe("2026-12-20");
		await expect
			.element(page.getByRole("heading", { name: "Make your page yours", level: 2 }))
			.toBeInTheDocument();
		expect(article.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-20");
	});

	it("shows the Portuguese title, line and date without English text", async () => {
		Object.assign(appPage.data, { locale: "pt", dict: mergeDictionary("pt", []) });
		render(UpdateEntry, { update });

		await expect
			.element(page.getByRole("heading", { name: "Deixa sua página com a sua cara" }))
			.toBeInTheDocument();
		await expect.element(page.getByText("Monte seu próprio tema de cores.")).toBeInTheDocument();
		await expect.element(page.getByText("20 de dezembro de 2026")).toBeInTheDocument();
		await expect
			.element(page.getByText("Make your page yours", { exact: true }))
			.not.toBeInTheDocument();
	});

	it("keeps Under the hood closed until opened, and omits it when there are no notes", async () => {
		Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });
		const { container } = render(UpdateEntry, { update });

		const details = container.querySelector("details");
		expect(details?.open).toBe(false);
		await page.getByText("Under the hood").click();
		expect(details?.open).toBe(true);

		const withoutNotes = { ...update };
		delete withoutNotes.under_the_hood;
		const { container: withoutNotesContainer } = render(UpdateEntry, { update: withoutNotes });
		expect(withoutNotesContainer.querySelector("details")).toBeNull();
	});

	it("copies the update's shareable link", async () => {
		Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });
		const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
		render(UpdateEntry, { update });

		await page.getByRole("button", { name: "Copy link to Make your page yours" }).click();

		expect(writeText).toHaveBeenCalledWith(`${location.origin}/changelog#2026-12-20`);
	});

	it("opens external line links in a new tab", async () => {
		Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });
		render(UpdateEntry, { update });

		const link = page.getByRole("link", { name: "Read about themes" }).element();
		expect(link.getAttribute("href")).toBe("https://example.com/themes");
		expect(link.getAttribute("target")).toBe("_blank");
		expect(link.getAttribute("rel")).toContain("noopener");
	});

	it("sets the picture's dimensions, alt text and lazy loading", async () => {
		Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });
		render(UpdateEntry, { update });

		const image = page.getByRole("img", { name: "Theme editor preview" }).element();
		expect(image.getAttribute("width")).toBe("1344");
		expect(image.getAttribute("height")).toBe("840");
		expect(image.getAttribute("loading")).toBe("lazy");
	});
});
