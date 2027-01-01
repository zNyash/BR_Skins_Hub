<script lang="ts">
	import { onDestroy } from "svelte";
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import DevicePicker from "$comp/setup/device-picker.svelte";
	import { loadDevices, type PickerDevice } from "$lib/setup/device-catalog";
	import { heightForWidth, widthForHeight, type AreaChange } from "../area-drag";
	import { centreCaption, flipHandedness, type Setup } from "$lib/setup/setup";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { createDraftHistory } from "../draft-history.svelte";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import { Button } from "@brskins/ui/primitives/button";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { cn } from "@brskins/ui/utils";
	import type { MainInputDraft } from "../main-input.svelte";
	import { otdSettingsHint, parseOtdSettings, type OtdProfile } from "$lib/setup/otd";
	import { saveSetup } from "../save-setup";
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
	import AreaHandles from "./area-handles.svelte";
	import FilterList from "./filter-list.svelte";
	import SwitchField from "./switch-field.svelte";
	import TabletDiagram from "$comp/setup/tablet-diagram.svelte";
	import UnitInput from "./unit-input.svelte";
	import { errorMessage } from "$lib/api";

	// The tablet card's editor, shown in its place while Edit is on. It saves through the page's
	// unsaved bar; the main-input switch shares the panel's draft with the mouse's.
	let { player, main }: { player: PlayerWithSkins; main: MainInputDraft } = $props();

	const tablet = createDraft<TabletDraft>({
		loaded: () => tabletDraftFrom(player.setup?.tablet, player.devices.tablet ?? null),
		isChanged: tabletChanged,
		send: (d) => saveSetup(player._id, tabletPatch(d))
	});
	const history = createDraftHistory<TabletDraft>({
		draft: () => tablet.draft,
		replace: (next) => {
			tablet.draft = next;
			changing = false;
		},
		isDirty: tablet.isDirty,
		loaded: () => player.setup?.tablet,
		onreplaced: takeRatio
	});
	registerEditor({
		isDirty: tablet.isDirty,
		reset: () => asOneStep(tablet.reset),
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
	let fileOver = $state(false);
	let fileInput = $state<HTMLInputElement | null>(null);
	let importPopover = $state<HTMLDivElement | null>(null);

	const otdHint = $derived(
		otdSettingsHint(typeof navigator === "undefined" ? "" : navigator.userAgent)
	);
	const lockedSize = $derived(
		linked?.full_w !== undefined && linked?.full_h !== undefined
			? { w: linked.full_w, h: linked.full_h }
			: null
	);
	// The diagram reads a saved-shaped tablet: nulls dropped, the linked device's size filled in.
	const diagramTablet = $derived.by(() => {
		const clean = Object.fromEntries(
			Object.entries(draft).filter(([, v]) => v !== null && v !== undefined)
		) as NonNullable<Setup["tablet"]>;
		return lockedSize ? { ...clean, full_w: lockedSize.w, full_h: lockedSize.h } : clean;
	});
	const hasArea = $derived(Boolean(draft.area_w && draft.area_h));
	/** Without the tablet's size there is nothing to measure a drag against. */
	const canDrag = $derived(hasArea && Boolean(diagramTablet.full_w && diagramTablet.full_h));
	const areaName = $derived(
		[
			t("public.setup.area_label", { w: draft.area_w ?? "", h: draft.area_h ?? "" }),
			centreCaption(diagramTablet, t),
			t("profile.tablet.area_keys")
		].join(". ")
	);
	const filterCount = $derived(draft.filters?.length ?? 0);

	/** A change that undo takes back on its own, whatever came right before or after it. */
	function asOneStep<Result>(change: () => Result): Result {
		history.settle();
		const result = change();
		history.settle();
		takeRatio();
		return result;
	}

	let keepProportions = $state(false);
	/** Width / height while proportions are kept. Taken once, so rounding never makes it drift. */
	let keptRatio = $state<number | null>(null);

	function takeRatio() {
		const { area_w, area_h } = tablet.draft.card;
		keptRatio = keepProportions && area_w && area_h ? area_w / area_h : null;
	}

	function typeWidth(width: number | null | undefined) {
		draft.area_w = width;
		if (!width) return;
		if (keptRatio) draft.area_h = heightForWidth(width, keptRatio);
		else takeRatio();
	}

	function typeHeight(height: number | null | undefined) {
		draft.area_h = height;
		if (!height) return;
		if (keptRatio) draft.area_w = widthForHeight(height, keptRatio);
		else takeRatio();
	}

	/** On touch: the area was tapped, so it can be dragged. */
	let areaSelected = $state(false);
	let beforeDrag: TabletDraft | null = null;

	function startDrag() {
		history.hold();
		beforeDrag = $state.snapshot(tablet.draft) as TabletDraft;
	}

	function changeArea({ w, h, cx, cy }: AreaChange) {
		Object.assign(draft, { area_w: w, area_h: h, center_x: cx, center_y: cy });
	}

	function endDrag(cancelled: boolean) {
		if (cancelled && beforeDrag) tablet.draft = beforeDrag;
		beforeDrag = null;
		history.release();
	}

	/** Arrow presses closer together than this are one undo step, read out once. */
	const NUDGE_PAUSE_MS = 600;
	let nudgeTimer: ReturnType<typeof setTimeout> | undefined;
	let nudgedTo = $state("");

	function nudge(change: AreaChange) {
		changeArea(change);
		clearTimeout(nudgeTimer);
		nudgeTimer = setTimeout(() => {
			history.settle();
			nudgedTo = centreCaption(diagramTablet, t);
		}, NUDGE_PAUSE_MS);
	}
	onDestroy(() => clearTimeout(nudgeTimer));

	let root = $state<HTMLDivElement>();

	/** Another text field, or a window over the page, keeps its own Ctrl+Z. */
	function hasItsOwnUndo(target: EventTarget | null): boolean {
		if (!(target instanceof Element) || root?.contains(target)) return false;
		const typing = "input, textarea, select, [contenteditable]:not([contenteditable=false])";
		return target.closest(`${typing}, [role=dialog]`) !== null;
	}

	function onUndoKeys(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey) || event.altKey || event.defaultPrevented) return;
		const key = event.key.toLowerCase();
		const isRedo = key === "y" || (key === "z" && event.shiftKey);
		if (key !== "z" && !isRedo) return;
		if (hasItsOwnUndo(event.target)) return;
		event.preventDefault();
		if (isRedo) history.redo();
		else history.undo();
	}

	function flipArea() {
		Object.assign(draft, flipHandedness(diagramTablet));
	}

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
			toast.error(errorMessage(err, t("profile.import.read_failed")));
		}
	}

	async function applyProfile(profile: OtdProfile) {
		const before = $state.snapshot(tablet.draft) as TabletDraft;
		// Without the catalog (offline, failed load) the name goes in as typed, linked on save.
		const devices = await loadDevices("tablet").catch(() => [] as PickerDevice[]);
		const device = asOneStep(() => applyImport(tablet.draft, profile, devices));
		profiles = [];
		const n = profile.filters.length;
		const summary = t("profile.import.summary", { count: n });
		toast.success(t("profile.import.filled", { name: device?.name ?? profile.tablet }), {
			description: device ? `${t("profile.import.linked")} ${summary}` : summary,
			action: {
				label: t("profile.import.undo"),
				onClick: () => asOneStep(() => (tablet.draft = before))
			}
		});
	}

	async function copyPath() {
		try {
			await navigator.clipboard.writeText(otdHint.path);
		} catch {
			toast.error(t("public.link.copy_failed_detail"));
			return;
		}
		toast.success(t("profile.import.path_copied"));
	}

	const num = (key: keyof Draft) => ({
		get: () => draft[key] as number | null | undefined,
		set: (v: number | null | undefined) => {
			(draft as Record<string, unknown>)[key] = v;
		}
	});
</script>

{#snippet pairRow(
	a: keyof Draft,
	b: keyof Draft,
	sep: string,
	label: TKey,
	labels: [TKey, TKey],
	x = num(a),
	y = num(b)
)}
	<div class="flex min-w-0 flex-col gap-2">
		<span class="text-label" id="te-{a}-label">{t(label)}</span>
		<div class="flex items-center gap-2" role="group" aria-labelledby="te-{a}-label">
			<UnitInput
				type="number"
				step="any"
				unit="mm"
				aria-label={t(labels[0])}
				inputClass="area-num"
				bind:value={x.get, x.set}
			/>
			<span class="text-caption text-text-muted">{sep}</span>
			<UnitInput
				type="number"
				step="any"
				unit="mm"
				aria-label={t(labels[1])}
				inputClass="area-num"
				bind:value={y.get, y.set}
			/>
		</div>
	</div>
{/snippet}

{#snippet rotationRow()}
	{@const rot = num("rotation")}
	<div class="flex min-w-0 flex-col gap-2">
		<label for="te-rotation" class="text-label">{t("public.setup.rotation")}</label>
		<div class="flex items-center gap-2">
			<div class="min-w-0 flex-1">
				<UnitInput
					id="te-rotation"
					type="number"
					step="any"
					unit="°"
					inputClass="area-num"
					bind:value={rot.get, rot.set}
				/>
			</div>
			<Button variant="secondary" size="sm" class="shrink-0" onclick={flipArea}>
				{t("profile.tablet.flip_handedness")}
			</Button>
		</div>
	</div>
{/snippet}

<svelte:window onkeydown={onUndoKeys} />

<!-- Moving to another field or pressing something closes the undo step of what came before. -->
<div
	bind:this={root}
	role="region"
	aria-labelledby="te-title"
	onpointerdowncapture={history.settle}
	onfocusincapture={history.settle}
	onclickcapture={history.settle}
	class="tablet-editor @container relative flex flex-col gap-4 rounded-lg bg-layer-1 p-4 ring-1 ring-layer-3"
	ondragover={(e) => {
		if (!e.dataTransfer?.types.includes("Files")) return;
		e.preventDefault();
		fileOver = true;
	}}
	ondragleave={(e) => {
		if (e.currentTarget === e.target) fileOver = false;
	}}
	ondrop={(e) => {
		e.preventDefault();
		fileOver = false;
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
							<code class="min-w-0 flex-1 text-caption break-all">{otdHint.path}</code>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={t("profile.import.copy_path")}
								onclick={copyPath}
							>
								<Icon name="copy" class="size-4" />
							</Button>
						</div>
						<p class="text-caption text-text-muted">{t(otdHint.howTo)}</p>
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
			<SwitchField
				id="te-main"
				label={t("profile.editor.main_input")}
				bind:checked={() => main.is("tablet"), (on) => main.set("tablet", on)}
			/>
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
				<div class="flex flex-col gap-2">
					<span class="text-label">{t("profile.field.model")}</span>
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
							<FadeText text={linked?.name ?? draft.model ?? ""} class="text-body-strong" />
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
		</section>

		<section class="area-section flex flex-col gap-3" aria-labelledby="te-area">
			<div class="flex items-center justify-between gap-3">
				<h3 id="te-area" class="text-body-strong">{t("public.setup.area")}</h3>
				<div class="flex gap-1">
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("profile.tablet.undo")}
						title={t("profile.tablet.undo")}
						disabled={!history.canUndo}
						onclick={history.undo}
					>
						<Icon name="undo-2" class="size-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={t("profile.tablet.redo")}
						title={t("profile.tablet.redo")}
						disabled={!history.canRedo}
						onclick={history.redo}
					>
						<Icon name="redo-2" class="size-4" />
					</Button>
				</div>
			</div>
			<div class="grid grid-cols-1 items-stretch gap-4 @xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
				{#if hasArea}
					<div class="flex min-h-40 flex-col gap-2">
						<!-- On its own row it's as big as the width allows: small drawings are hard to drag on. -->
						<TabletDiagram
							tablet={diagramTablet}
							showRatio
							class="aspect-[4/3] max-h-72 w-full @xl:aspect-auto @xl:max-h-none @xl:flex-1"
						>
							{#snippet layer({ area, tablet: fullSize, scale, pastEdge, holdScale })}
								<AreaHandles
									{area}
									tablet={fullSize}
									{scale}
									{pastEdge}
									ratio={keptRatio}
									name={areaName}
									position={nudgedTo}
									bind:selected={areaSelected}
									onstart={() => {
										holdScale(true);
										startDrag();
									}}
									onchange={changeArea}
									onend={(cancelled) => {
										holdScale(false);
										endDrag(cancelled);
									}}
									onnudge={nudge}
								/>
							{/snippet}
						</TabletDiagram>
						{#if canDrag}
							<!-- Keeps its place once the area is tapped, so nothing moves under the finger. -->
							<p
								class={cn(
									"hidden text-center text-caption text-text-muted pointer-coarse:block",
									areaSelected && "invisible"
								)}
							>
								{t("profile.tablet.tap_area")}
							</p>
						{/if}
					</div>
				{:else}
					<div
						class="flex h-full min-h-40 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-layer-4 p-3 text-center text-caption text-text-muted"
					>
						<Icon name="square-dashed" class="size-5" />
						{t("profile.tablet.no_area")}
					</div>
				{/if}
				<div class="flex flex-col justify-center gap-3">
					{@render pairRow(
						"area_w",
						"area_h",
						"×",
						"profile.tablet.size",
						["profile.field.area_w", "profile.field.area_h"],
						{ ...num("area_w"), set: typeWidth },
						{ ...num("area_h"), set: typeHeight }
					)}
					<div class="flex items-center justify-between gap-3">
						<label for="te-keep" class="text-label">{t("profile.tablet.keep_proportions")}</label>
						<Switch
							id="te-keep"
							bind:checked={
								() => keepProportions,
								(on) => {
									keepProportions = on;
									takeRatio();
								}
							}
						/>
					</div>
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
					<div class="px-3 pt-1 pb-3">
						{@render pairRow("full_w", "full_h", "×", "profile.tablet.size", [
							"profile.tablet.full_width",
							"profile.tablet.full_height"
						])}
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

	{#if fileOver}
		<div
			class="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[inherit] border-2 border-dashed border-accent-color bg-surface/90 text-body-strong"
		>
			<Icon name="file-json" class="size-8 text-accent-color" />
			{t("profile.import.drop")}
		</div>
	{/if}
</div>

<style>
	/* The area inputs are narrow: tighter padding, so values like 152.4 fit whole. */
	:global(.area-num) {
		padding-inline: 8px;
	}
</style>
