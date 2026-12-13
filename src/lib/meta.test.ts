import { describe, expect, it } from "vitest";
import { mergeDictionary, translate } from "$lib/i18n/core";
import { english, type Translate } from "$lib/i18n/english";
import {
	canonicalUrl,
	clip,
	pageTitle,
	playerMeta,
	skinMeta,
	staticMeta,
	type MetaPlayer
} from "./meta";

const ptDict = mergeDictionary("pt", []);
const portuguese: Translate = (key, params) => translate(ptDict, "pt", key, params);

const url = new URL("https://brskins.com/player/12976255");
const withTab = (u: URL, tab: string) => new URL(`${u.href}?tab=${tab}`);
const skinUrl = new URL("https://brskins.com/skins/k1");

const nyash: MetaPlayer = {
	name: "NYASH",
	osu_id: 12976255,
	bio: "Eu criei essa bagaça aqui tlgd",
	skins: [
		{ name: "zdryash new", main: true, hidden: false },
		{ name: "zdrafis v2", main: true, hidden: false },
		{ name: "secret", main: false, hidden: true }
	],
	setup: { main_input: "tablet", mouse: { model: "Razer Deathadder V2 Mini" } },
	devices: { tablet: { name: "Wacom CTL-472" }, keyboard: { name: "Gamakay TK75HE V1" } }
};

describe("titles and urls", () => {
	it("suffixes the site name", () => {
		expect(pageTitle("Skins")).toBe("Skins · BR Skins Hub");
	});

	it("keeps only ?tab= in the canonical url", () => {
		expect(canonicalUrl(new URL("https://brskins.com/player/1?q=foo&tab=setup&x=1"))).toBe(
			"https://brskins.com/player/1?tab=setup"
		);
		expect(canonicalUrl(new URL("https://brskins.com/?q=foo"))).toBe("https://brskins.com/");
	});

	it("clips long text on a word boundary", () => {
		const long = "a ".repeat(150);
		expect(clip(long)).toMatch(/…$/);
		expect(clip(long).length).toBeLessThanOrEqual(201);
		expect(clip("short")).toBe("short");
	});
});

describe("playerMeta", () => {
	it("shows the bio and the skin line by default", () => {
		const m = playerMeta(nyash, url);
		expect(m.title).toBe("NYASH · BR Skins Hub");
		expect(m.ogTitle).toBe("NYASH");
		expect(m.description).toBe("Eu criei essa bagaça aqui tlgd\nUses 2 skins · main: zdryash new");
		expect(m.image).toBe("https://brskins.com/og/player/12976255.png");
		expect(m.card).toBe("summary_large_image");
		expect(m.url).toBe("https://brskins.com/player/12976255");
	});

	it("gives a tab link its own card, but the tab title stays plain", () => {
		const setup = playerMeta(nyash, withTab(url, "setup"));
		expect(setup.title).toBe("NYASH · BR Skins Hub");
		expect(setup.ogTitle).toBe("NYASH · Setup");
		expect(setup.description).toBe(
			"Plays on Wacom CTL-472, Razer Deathadder V2 Mini, Gamakay TK75HE V1 · tablet player"
		);
		expect(playerMeta(nyash, withTab(url, "skins")).description).toBe(
			"Uses 2 skins · main: zdryash new"
		);
		expect(playerMeta(nyash, withTab(url, "skins")).ogTitle).toBe("NYASH · Skins");
		expect(playerMeta(nyash, withTab(url, "about")).description).toBe(
			"Eu criei essa bagaça aqui tlgd"
		);
	});

	it("treats an unknown tab as no tab and drops ?q=", () => {
		expect(playerMeta(nyash, withTab(url, "toString")).ogTitle).toBe("NYASH");
		const junk = playerMeta(nyash, new URL(`${url.href}?tab=nonsense&q=foo`));
		expect(junk.ogTitle).toBe("NYASH");
		expect(junk.url).toBe("https://brskins.com/player/12976255");
	});

	it("ignores hidden skins", () => {
		const hiddenOnly = {
			...nyash,
			bio: undefined,
			skins: [{ name: "x", main: true, hidden: true }]
		};
		expect(playerMeta(hiddenOnly, url).description).toBe("No skins yet");
	});

	it("drops the main part without a main skin", () => {
		const noMain = { ...nyash, bio: undefined, skins: [{ name: "x", main: false, hidden: false }] };
		expect(playerMeta(noMain, url).description).toBe("Uses 1 skin");
	});

	it("says so when there is no setup", () => {
		const bare = { ...nyash, setup: undefined, devices: {} };
		expect(playerMeta(bare, withTab(url, "setup")).description).toBe("No setup yet");
	});

	it("falls back to the description as plain text on About", () => {
		const p = { ...nyash, bio: undefined, description: "## Hi\n**bold** [b]tag[/b] text" };
		expect(playerMeta(p, withTab(url, "about")).description).toBe("Hi bold tag text");
	});
});

describe("skinMeta", () => {
	it("names the author and the counts", () => {
		expect(
			skinMeta(
				{ _id: "k1", name: "zdryash new", author: "nyash", download_count: 12, players: [{}] },
				skinUrl,
				english
			)
		).toMatchObject({
			title: "zdryash new by nyash · BR Skins Hub",
			ogTitle: "zdryash new by nyash",
			description: "osu! skin by nyash · used by 1 player · 12 downloads",
			image: "https://brskins.com/og/skin/k1.png",
			card: "summary_large_image"
		});
	});

	it("drops the parts it has no data for", () => {
		const m = skinMeta({ _id: "k1", name: "x", download_count: 0, players: [] }, skinUrl, english);
		expect(m.title).toBe("x · BR Skins Hub");
		expect(m.description).toBe("osu! skin");
	});

	it("puts the tab title in the visitor's language and keeps the embed English", () => {
		const skin = {
			_id: "k1",
			name: "zdryash new",
			author: "nyash",
			download_count: 0,
			players: []
		};
		const m = skinMeta(skin, skinUrl, portuguese);
		expect(m.title).toBe("zdryash new por nyash · BR Skins Hub");
		expect(m.ogTitle).toBe("zdryash new by nyash");
	});
});

describe("staticMeta", () => {
	it("uses the site image and a small card by default", () => {
		expect(
			staticMeta(
				"public.privacy.title",
				"What we store.",
				new URL("https://brskins.com/privacy?q=1"),
				english
			)
		).toEqual({
			title: "Privacy · BR Skins Hub",
			ogTitle: "Privacy",
			description: "What we store.",
			url: "https://brskins.com/privacy",
			image: "https://brskins.com/og/site.png",
			card: "summary"
		});
	});

	it("translates only the tab title", () => {
		const m = staticMeta("public.privacy.title", "What we store.", url, portuguese);
		expect(m.title).toBe("Privacidade · BR Skins Hub");
		expect(m.ogTitle).toBe("Privacy");
	});
});
