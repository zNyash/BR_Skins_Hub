import type { SetupPatch } from "$convex/lib/setup";
import type { PickerDevice } from "$lib/setup/device-catalog";
import {
	importedTablet,
	importedTabletDevice,
	type LinkedDevice,
	type Setup
} from "$lib/setup/setup";
import type { OtdProfile } from "$lib/setup/otd";
import { draftFromCard, type Draft } from "./setup-fields";

/**
 * The tablet card while it's being edited: the card's fields, the catalog device it links to (for
 * the device row) and the model text the player chose to keep unlinked, so typing back to it
 * restores the "keep as typed" flag.
 */
export type TabletDraft = {
	card: Draft;
	linked: LinkedDevice | PickerDevice | null;
	keptModel: string | null;
};

export function tabletDraftFrom(
	saved: Setup["tablet"] | undefined,
	linked: LinkedDevice | PickerDevice | null
): TabletDraft {
	// draftFromCard is shared by every card and starts PC storage; the tablet has none.
	const card = draftFromCard(saved as Draft | undefined);
	delete card.storage;
	card.filters ??= [];
	return { card, linked, keptModel: saved?.link === "manual" ? (saved.model ?? "") : null };
}

export function pickDevice(d: TabletDraft, device: PickerDevice | LinkedDevice) {
	d.card.device_id = device._id;
	d.card.model = device.name;
	d.card.link = null;
	d.keptModel = null;
	d.linked = device;
}

// "Change" on a linked device only opens the picker and leaves the draft alone: the device stays
// until another is picked, or until a typed name is kept in its place (this).
export function replaceWithTyped(d: TabletDraft, name: string) {
	d.card.device_id = null;
	d.card.model = name;
	d.card.link = "manual";
	d.keptModel = name;
	d.linked = null;
}

// Changing the kept text takes back a "keep as typed"; typing back to it restores it.
export function typeModel(d: TabletDraft, value: string) {
	d.card.model = value;
	// Typing only happens with nothing linked on screen, so a device_id left here points at a
	// deleted device: the new name gets matched on save instead.
	if (!d.linked) d.card.device_id = null;
	if (d.keptModel !== null) d.card.link = value === d.keptModel ? "manual" : null;
}

export function keepTyped(d: TabletDraft) {
	d.card.link = "manual";
	d.keptModel = d.card.model ?? "";
}

/**
 * Fills the draft from an OpenTabletDriver profile: its area and turned-on filters. The file's
 * tablet name is the catalog's, so the one device with that name is linked; without one (or
 * without the catalog) a different name goes in as typed and the server links it on save.
 * Returns the linked device, if any.
 */
export function applyImport(
	d: TabletDraft,
	profile: OtdProfile,
	catalog: readonly PickerDevice[]
): PickerDevice | null {
	const device = importedTabletDevice(profile.tablet, catalog);
	d.card = { ...d.card, ...profile.area, filters: profile.filters };
	if (device) {
		pickDevice(d, device);
	} else {
		const renamed = importedTablet(d.card, d.linked?.name, profile.tablet);
		if (renamed) {
			d.card = { ...d.card, ...renamed };
			d.linked = null;
			d.keptModel = null;
		}
	}
	return device;
}

// Number inputs give null when emptied; the server would drop those, so they never count or send.
const clean = (card: Draft) =>
	Object.fromEntries(
		Object.entries(card)
			.filter(([, v]) => v !== null && v !== undefined)
			.sort(([a], [b]) => a.localeCompare(b))
	);

export function tabletChanged(a: TabletDraft, b: TabletDraft): boolean {
	const key = (d: TabletDraft) => JSON.stringify([clean(d.card), d.linked?._id ?? null]);
	return key(a) !== key(b);
}

// A custom filter left untitled, or a setting row left blank, isn't data: it's left out, so it
// can't block the save (the server requires a filter path).
const filled = (filters: Draft["filters"]) =>
	filters
		?.filter((f) => f.path.trim() !== "")
		.map((f) => ({ ...f, settings: f.settings.filter((s) => s.property.trim() !== "") }));

export function tabletPatch(d: TabletDraft): SetupPatch {
	const card = clean(d.card) as Draft;
	if (card.filters) card.filters = filled(card.filters);
	return { tablet: card as SetupPatch["tablet"] };
}
