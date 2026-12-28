import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { createRawSnippet, type ComponentProps } from "svelte";
import Card from "./card.svelte";

const TITLE = "Wacom CTL-472";
const LONG_TITLE = "Logitech G PRO Wireless League of Legends Edition ".repeat(4).trim();
const IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs=";

const children = createRawSnippet(() => ({ render: () => "<p>Body</p>" }));

function renderCard(props: Partial<ComponentProps<typeof Card>>) {
	render(Card, { title: TITLE, children, ...props });
}

/** Tests load no Tailwind, so give a title the few styles that make it able to be cut off. */
const styles = document.createElement("style");
styles.textContent = `
	section { width: 200px; }
	.block { display: block; }
	.min-w-0 { min-width: 0; }
	.max-w-full { max-width: 100%; }
	.overflow-hidden { overflow: hidden; }
	.whitespace-nowrap { white-space: nowrap; }
`;

beforeAll(() => document.head.append(styles));
afterAll(() => styles.remove());

describe("Card", () => {
	it("opens from the title", async () => {
		const onOpen = vi.fn();
		renderCard({ onOpen });
		await page.getByRole("button", { name: TITLE }).click();
		expect(onOpen).toHaveBeenCalledTimes(1);
	});

	it("opens from the thumbnail, a mouse shortcut with no bigger photo on hover", async () => {
		const onOpen = vi.fn();
		renderCard({ onOpen, image: IMAGE });
		const thumbnail = document.querySelector("img")!.closest("button")!;
		await page.elementLocator(thumbnail).click();
		expect(onOpen).toHaveBeenCalledTimes(1);
		expect(thumbnail.getAttribute("tabindex")).toBe("-1");
		expect(thumbnail.getAttribute("aria-hidden")).toBe("true");
		expect(document.querySelectorAll("img")).toHaveLength(1);
	});

	it("names the title button with openLabel, and keeps the heading's own name", async () => {
		renderCard({ onOpen: () => {}, image: IMAGE, openLabel: (title) => `Open ${title}` });
		await expect.element(page.getByRole("button", { name: `Open ${TITLE}` })).toBeVisible();
		await expect.element(page.getByRole("heading", { name: TITLE, exact: true })).toBeVisible();
	});

	it("is plain without onOpen", async () => {
		renderCard({ image: IMAGE });
		await expect.element(page.getByText(TITLE)).toBeVisible();
		expect(page.getByRole("button").query()).toBeNull();
	});

	it("keeps a title that fits a button with no popover", async () => {
		renderCard({ onOpen: () => {} });
		await page.getByRole("button", { name: TITLE }).hover();
		await new Promise((resolve) => setTimeout(resolve, 600));
		expect(page.getByRole("tooltip").query()).toBeNull();
	});

	it("shows a cut-off title in full on hover, and still opens on click", async () => {
		const onOpen = vi.fn();
		renderCard({ title: LONG_TITLE, onOpen });
		const title = page.getByRole("button", { name: `${LONG_TITLE} details` });
		await title.hover();
		await expect.element(page.getByRole("tooltip")).toHaveTextContent(LONG_TITLE);
		await title.click();
		expect(onOpen).toHaveBeenCalledTimes(1);
		// The dialog it opens must not end up under the popover.
		await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();
		expect(title.element().querySelector("button, [role=button]")).toBeNull();
	});
});
