<script lang="ts">
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import DevicePicker from "$comp/device-picker.svelte";
	import { loadDevices, type PickerDevice } from "$lib/setup/device-catalog";
	import type { Setup } from "$lib/setup/setup";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { Switch } from "@brskins/ui/primitives/switch";
	import type { MainInputDraft } from "../main-input.svelte";
	import { otdSettingsHint, parseOtdSettings, type OtdProfile } from "../otd";
	import { sendSetup } from "../save-setup";
	import type { Draft } from "../setup-fields";
	import {
		applyImport,
		keepTyped,
		pickDevice,
		replaceWithTyped,
		tabletChanged,
		tabletDraftFrom,
		tabletPatch,
		typeModel,
		type TabletDraft
	} from "../tablet-draft";
	import FilterList from "./filter-list.svelte";
	import TabletDiagram from "./tablet-diagram.svelte";

	// The tablet card's editor, shown in its place while Edit is on. It saves through the page's
	// unsaved bar; the main-input switch shares the panel's draft with the mouse's.
	let { player, main }: { player: PlayerWithSkins; main: MainInputDraft } = $props();

	const tablet = createDraft<TabletDraft>({
		loaded: () => tabletDraftFrom(player.setup?.tablet, player.devices.tablet ?? null),
		isChanged: tabletChanged,
		send: (d) => sendSetup(player._id, tabletPatch(d))
	});
	registerEditor({
		isDirty: tablet.isDirty,
		reset: tablet.reset,
		save: tablet.save,
		status: tablet.status
	});
	const guard = useGuard();

	const draft = $derived(tablet.draft.card);
	const linked = $derived(tablet.draft.linked);

	let catalog = $state<PickerDevice[] | "loading" | "error">("loading");
	// Change opens the picker over the linked device; the draft changes only on a pick.
	let changing = $state(false);
	let changeQuery = $state("");
	let profiles = $state<OtdProfile[]>([]);
	let dragging = $state(false);
	let fileInput = $state<HTMLInputElement | null>(null);
	let importPopover = $state<HTMLDivElement | null>(null);

	const hint = $derived(
		otdSettingsHint(typeof navigator === "undefined" ? "" : navigator.userAgent)
	);
	const lockedSize = $derived(
		linked?.full_w !== undefined && linked?.full_h !== undefined
			? { w: linked.full_w, h: linked.full_h }
			: null
	);
	// The diagram reads a saved-shaped tablet: nulls dropped, the linked device's size filled in.
	const preview = $derived.by(() => {
		const clean = Object.fromEntries(
			Object.entries(draft).filter(([, v]) => v !== null && v !== undefined)
		) as NonNullable<Setup["tablet"]>;
		return lockedSize ? { ...clean, full_w: lockedSize.w, full_h: lockedSize.h } : clean;
	});
	const hasArea = $derived(Boolean(draft.area_w && draft.area_h));
	const filterCount = $derived(draft.filters?.length ?? 0);

	function fetchCatalog() {
		if (Array.isArray(catalog)) return;
		loadDevices("tablet").then(
			(list) => (catalog = list),
			() => (catalog = "error")
		);
	}

	async function importFile(file: File | undefined) {
		if (!file) return;
		// The file is in: the popover's job is done, whether it came from the picker or a drop.
		if (importPopover?.matches(":popover-open")) importPopover.hidePopover();
		try {
			const found = parseOtdSettings(await file.text(), t);
			if (found.length === 1) applyProfile(found[0]);
			else profiles = found;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : t("profile.import.read_failed"));
		}
	}

	async function applyProfile(profile: OtdProfile) {
		const before = $state.snapshot(tablet.draft) as TabletDraft;
		// Without the catalog (offline, failed load) the name goes in as typed, linked on save.
		const devices = await loadDevices("tablet").catch(() => [] as PickerDevice[]);
		const device = applyImport(tablet.draft, profile, devices);
		profiles = [];
		const n = profile.filters.length;
		const summary = t("profile.import.summary", { count: n });
		toast.success(t("profile.import.filled", { name: device?.name ?? profile.tablet }), {
			description: device ? `${t("profile.import.linked")} ${summary}` : summary,
			action: { label: t("profile.import.undo"), onClick: () => (tablet.draft = before) }
		});
	}

	async function copyPath() {
		await navigator.clipboard.writeText(hint.path);
		toast.success(t("profile.import.path_copied"));
	}

	const num = (key: keyof Draft) => ({
		get: () => draft[key] as number | null | undefined,
		set: (v: number | null | undefined) => ((draft as Record<string, unknown>)[key] = v)
	});
</script>

{#snippet numberField(key: keyof Draft, label: TKey, unit: string)}
	{@const b = num(key)}
	<div class="flex min-w-0 flex-col gap-2">
		<label for="te-{key}" class="text-label">
			{t(label)} <span class="text-text-muted">({unit})</span>
		</label>
		<Input id="te-{key}" type="number" step="any" class="bg-layer-2" bind:value={b.get, b.set} />
	</div>
{/snippet}

{#snippet pairRow(a: keyof Draft, b: keyof Draft, sep: string, label: TKey, labels: [TKey, TKey])}
	{@const x = num(a)}
	{@const y = num(b)}
	<div class="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3">
		<span class="text-label">{t(label)}</span>
		<div class="flex items-center gap-2">
			<Input
				type="number"
				step="any"
				aria-label="{t(labels[0])} (mm)"
				class="area-num bg-layer-2"
				bind:value={x.get, x.set}
			/>
			<span class="text-caption text-text-muted">{sep}</span>
			<Input
				type="number"
				step="any"
				aria-label="{t(labels[1])} (mm)"
				class="area-num bg-layer-2"
				bind:value={y.get, y.set}
			/>
			<span class="w-6 shrink-0 text-caption text-text-muted">mm</span>
		</div>
	</div>
{/snippet}

{#snippet rotationRow()}
	{@const rot = num("rotation")}
	<div class="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3">
		<label for="te-rotation" class="text-label">{t("public.setup.rotation")}</label>
		<div class="flex items-center gap-2">
			<Input
				id="te-rotation"
				type="number"
				step="any"
				class="area-num min-w-0 flex-1 bg-layer-2"
				bind:value={rot.get, rot.set}
			/>
			<span class="w-6 shrink-0 text-caption text-text-muted">°</span>
		</div>
	</div>
{/snippet}

<div
	role="region"
	aria-labelledby="te-title"
	class="tablet-editor @container relative flex flex-col gap-5 rounded-lg bg-layer-1 p-4 ring-1 ring-layer-3"
	ondragover={(e) => {
		if (!e.dataTransfer?.types.includes("Files")) return;
		e.preventDefault();
		dragging = true;
	}}
	ondragleave={(e) => {
		if (e.currentTarget === e.target) dragging = false;
	}}
	ondrop={(e) => {
		e.preventDefault();
		dragging = false;
		importFile(e.dataTransfer?.files[0]);
	}}
>
	<header class="editor-header flex items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-3">
			<div
				class="flex size-8 shrink-0 items-center justify-center rounded-md bg-layer-2 text-accent-color"
			>
				<Icon name="tablet" class="size-4" />
			</div>
			<h3 id="te-title" class="min-w-0 text-card-title text-accent-color">
				{t("profile.card.tablet")}
			</h3>
		</div>
		<div class="flex items-center gap-2">
			<Popover bind:ref={importPopover} motion="fade" hover={false} class="w-80 p-3">
				{#snippet trigger(props)}
					<Button {...props} variant="secondary" size="sm" class="popover-trigger">
						<Icon name="file-json" class="size-4" />
						{t("profile.import.button")}
					</Button>
				{/snippet}
				<div class="flex flex-col gap-3">
					<p class="text-body-strong">{t("profile.import.title")}</p>
					<p class="text-caption text-text-muted">{t("profile.import.intro")}</p>
					<Button onclick={() => fileInput?.click()}>
						<Icon name="upload" class="size-4" />
						{t("profile.import.choose")}
					</Button>
					<div class="flex flex-col gap-2">
						<span class="text-label text-text-muted">{t("profile.import.where")}</span>
						<div class="flex items-center gap-2 rounded-md bg-layer-2 py-1 pr-1 pl-3">
							<code class="min-w-0 flex-1 text-caption break-all">{hint.path}</code>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("profile.import.copy_path")}
								onclick={copyPath}
							>
								<Icon name="copy" class="size-4" />
							</Button>
						</div>
						<p class="text-caption text-text-muted">{t(hint.howTo)}</p>
					</div>
				</div>
			</Popover>
		</div>
	</header>

	<input
		bind:this={fileInput}
		type="file"
		accept=".json,application/json"
		class="hidden"
		onchange={(e) => {
			importFile(e.currentTarget.files?.[0]);
			e.currentTarget.value = "";
		}}
	/>

	{#if profiles.length > 1}
		<div class="flex flex-col gap-2 rounded-md bg-layer-2 p-3">
			<span class="text-body">{t("profile.import.pick_profile")}</span>
			<div class="flex flex-wrap gap-2">
				{#each profiles as profile, i (i)}
					<Button
						variant="secondary"
						size="sm"
						class="bg-layer-3"
						onclick={() => applyProfile(profile)}
					>
						{profile.tablet}
					</Button>
				{/each}
			</div>
		</div>
	{/if}

	<form
		id="tablet-form"
		class="flex flex-col gap-6"
		onsubmit={(e) => {
			e.preventDefault();
			guard.save();
		}}
	>
		<section
			class="device-section flex flex-col gap-3"
			aria-label={t("profile.tablet.model_section")}
		>
			<!-- Linked to a device that was since deleted: the typed model shows, as on the card. -->
			{#if changing}
				<div class="flex flex-col gap-2">
					<label for="te-model" class="text-label">{t("profile.field.model")}</label>
					<DevicePicker
						type="tablet"
						devices={catalog}
						inputId="te-model"
						inputClass="bg-layer-2"
						autoOpen
						pinned={draft.device_id ?? undefined}
						bind:query={changeQuery}
						onFocus={fetchCatalog}
						onPick={(device) => {
							pickDevice(tablet.draft, device);
							changing = false;
						}}
						onKeepTyped={() => {
							replaceWithTyped(tablet.draft, changeQuery.trim());
							changing = false;
						}}
						onDismiss={() => (changing = false)}
					/>
				</div>
			{:else if draft.device_id && linked}
				<div class="flex items-center gap-3 rounded-md bg-layer-2 p-2">
					<div
						class="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-layer-4 text-text-muted"
					>
						{#if linked?.image_url}
							<img src={linked.image_url} alt="" class="size-full object-contain" />
						{:else}
							<Icon name="tablet" class="size-5" />
						{/if}
					</div>
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<span class="truncate text-body-strong">{linked?.name ?? draft.model}</span>
						<span class="text-caption text-text-muted">
							{t("profile.editor.from_catalog")}{#if lockedSize}&nbsp;· {lockedSize.w} × {lockedSize.h}
								mm{/if}
						</span>
					</div>
					<Button
						variant="ghost"
						size="sm"
						class="hover:bg-layer-3"
						onclick={() => {
							changeQuery = "";
							changing = true;
						}}
					>
						{t("profile.editor.change")}
					</Button>
				</div>
			{:else}
				<div class="flex flex-col gap-2">
					<label for="te-model" class="text-label">{t("profile.field.model")}</label>
					<DevicePicker
						type="tablet"
						devices={catalog}
						inputId="te-model"
						inputClass="bg-layer-2"
						bind:query={() => draft.model ?? "", (value) => typeModel(tablet.draft, value)}
						onFocus={fetchCatalog}
						onPick={(device) => pickDevice(tablet.draft, device)}
						onKeepTyped={() => keepTyped(tablet.draft)}
					/>
				</div>
			{/if}
			<label class="flex items-center justify-between gap-3 text-body">
				{t("profile.editor.main_input")}
				<Switch bind:checked={() => main.is("tablet"), (on) => main.set("tablet", on)} />
			</label>
		</section>

		<section class="area-section flex flex-col gap-3" aria-labelledby="te-area">
			<h3 id="te-area" class="text-body-strong">{t("public.setup.area")}</h3>
			<div class="grid grid-cols-1 items-stretch gap-4 @xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
				{#if hasArea}
					<TabletDiagram tablet={preview} class="h-full min-h-40" />
				{:else}
					<div
						class="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-layer-4 p-3 text-center text-caption text-text-muted"
					>
						<Icon name="square-dashed" class="size-5" />
						{t("profile.tablet.no_area")}
					</div>
				{/if}
				<div class="flex flex-col justify-center gap-3">
					{@render pairRow("area_w", "area_h", "×", "profile.tablet.size", [
						"profile.field.area_w",
						"profile.field.area_h"
					])}
					{@render pairRow("center_x", "center_y", ",", "profile.tablet.centre", [
						"profile.field.center_x",
						"profile.field.center_y"
					])}
					{@render rotationRow()}
				</div>
			</div>
			{#if !lockedSize}
				<details class="group rounded-md bg-layer-1">
					<summary
						class="flex cursor-pointer list-none items-center gap-2 rounded-md px-3 py-2 text-body text-text-muted hover:text-text"
					>
						<Icon
							name="chevron-right"
							class="size-4 transition-transform duration-fast group-open:rotate-90"
						/>
						{t("profile.tablet.full_size")}
						<span class="ml-auto text-caption">
							{draft.full_w && draft.full_h
								? `${draft.full_w} × ${draft.full_h} mm`
								: t("profile.tablet.full_size_hint")}
						</span>
					</summary>
					<div class="grid grid-cols-2 gap-3 px-3 pt-1 pb-3">
						{@render numberField("full_w", "profile.tablet.full_width", "mm")}
						{@render numberField("full_h", "profile.tablet.full_height", "mm")}
					</div>
				</details>
			{/if}
		</section>

		<section class="filters-section flex flex-col gap-3" aria-labelledby="te-filters">
			<h3 id="te-filters" class="text-body-strong">
				{t("profile.tablet.filters")}
				{#if filterCount}<span class="text-text-muted">{filterCount}</span>{/if}
			</h3>
			{#if draft.filters}
				<FilterList bind:filters={draft.filters} />
			{/if}
		</section>
	</form>

	{#if dragging}
		<div
			class="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[inherit] border-2 border-dashed border-accent-color bg-surface/90 text-body-strong"
		>
			<Icon name="file-json" class="size-8 text-accent-color" />
			{t("profile.import.drop")}
		</div>
	{/if}
</div>

<style>
	/* The area inputs are narrow: no spinner arrows (arrow keys and the wheel still step the
	   value), tighter padding and equal-width digits, so values like 152.4 fit whole. */
	:global(.area-num) {
		padding-inline: 8px;
		font-variant-numeric: tabular-nums;
		appearance: textfield;
	}
	:global(.area-num)::-webkit-inner-spin-button,
	:global(.area-num)::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
</style>
