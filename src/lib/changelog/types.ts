import type { Locale } from "$lib/i18n/core";

export type LocalText = Record<Locale, string>;

export type ChangelogLine = {
	text: LocalText;
	link?: { href: string; label: LocalText };
};

export type ChangelogImage = {
	src: string;
	width: number;
	height: number;
	alt: LocalText;
};

export type ChangelogUpdate = {
	title: LocalText;
	lines: ChangelogLine[];
	under_the_hood?: ChangelogLine[];
	image?: ChangelogImage;
};

export type DatedUpdate = ChangelogUpdate & { date: string };
