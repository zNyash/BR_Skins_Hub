<script lang="ts">
	import DevicePicker from "$comp/setup/device-picker.svelte";
	import { t } from "$lib/i18n/t.svelte";
	import { LINKABLE_CARDS, type LinkableCard } from "$convex/lib/setupLinks";
	import { loadDevices, type PickerDevice } from "$lib/setup/device-catalog";
	import { DEVICE_ICONS } from "$lib/setup/devices";
	import {
		CARD_INFO,
		CLIENT_LABELS,
		FRAME_LIMITERS,
		STORAGE_LABELS,
		findColor,
		limiterForClient,
		picksColor,
		type Client
	} from "$lib/setup/setup";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Select from "@brskins/ui/primitives/select";
	import * as ToggleGroup from "@brskins/ui/primitives/toggle-group";
	import { cn } from "@brskins/ui/utils";
	import {
		cardChanged,
		cardDraftFrom,
		cardPatch,
		clearCard,
		rawInputOn,
		rtOn,
		setRawInput,
		setRt,
		type CardDraft,
		type PlainCard
	} from "../card-draft";
	import type { MainInputDraft } from "../main-input.svelte";
	import { saveSetup } from "../save-setup";
	import { FIELDS, MAX_DRIVES, PC_FIELDS, type Draft, type Field } from "../setup-fields";
	import { keepTyped, pickDevice, replaceWithTyped, typeModel } from "../tablet-draft";
	import KeybindInput from "./keybind-input.svelte";
	import SwitchField from "./switch-field.svelte";
	import UnitInput from "./unit-input.svelte";

	// The in-place form for every card but the tablet, which has its own editor. Saves through the
	// page's unsaved bar.
	let { id, player, main }: { id: PlainCard; player: PlayerWithSkins; main: MainInputDraft } =
		$props();

	const isLinkable = (card: PlainCard): card is PlainCard & LinkableCard =>
		(LINKABLE_CARDS as readonly string[]).includes(card);

	const editor = createDraft<CardDraft>({
		loaded: () =>
			cardDraftFrom(id, player.setup ?? {}, isLinkable(id) ? (player.devices[id] ?? null) : null),
		isChanged: cardChanged,
		send: (d) => saveSetup(player._id, cardPatch(id, d))
	});
	registerEditor({
		isDirty: editor.isDirty,
		reset: editor.reset,
		save: editor.save,
		status: editor.status
	});
	const guard = useGuard();

	const info = $derived(CARD_INFO[id]);
	const draft = $derived(editor.draft.card);
	const fields = $derived<Field[]>(id === "pc" ? PC_FIELDS : FIELDS[id]);
	let catalog = $state<PickerDevice[] | "loading" | "error">("loading");
	// Change opens the picker over the linked device; the draft changes only on a pick.
	let changing = $state(false);
	let changeQuery = $state("");

	const unitOf = (f: Field) => (f.unit === "in" ? t("public.setup.inches") : f.unit);
	const num = (key: keyof Draft) => ({
		get: () => draft[key] as number | null | undefined,
		set: (v: number | null | undefined) => ((draft as Record<string, unknown>)[key] = v)
	});

	function fetchCatalog(type: LinkableCard) {
		if (Array.isArray(catalog)) return;
		loadDevices(type).then(
			(list) => (catalog = list),
			() => (catalog = "error")
		);
	}
</script>

{#snippet field(f: Field)}
	{@const inputId = `ce-${id}-${f.key}`}
	<div class={cn("flex min-w-0 flex-col gap-2", f.wide && "@md:col-span-2")}>
		<label for={inputId} class="text-label">{t(f.label)}</label>
		{#if f.pair}
			{@const x = num(f.key)}
			{@const y = num(f.pair.key)}
			<div class="flex items-center gap-2">
				<UnitInput
					id={inputId}
					type="number"
					step={f.whole ? 1 : "any"}
					unit={unitOf(f)}
					aria-label={t(f.pair.labels[0])}
					bind:value={x.get, x.set}
				/>
				<span class="text-caption text-text-muted">×</span>
				<UnitInput
					type="number"
					step={f.whole ? 1 : "any"}
					unit={unitOf(f)}
					aria-label={t(f.pair.labels[1])}
					bind:value={y.get, y.set}
				/>
			</div>
		{:else if f.number}
			{@const v = num(f.key)}
			<UnitInput
				id={inputId}
				type="number"
				step={f.whole ? 1 : "any"}
				unit={unitOf(f)}
				bind:value={v.get, v.set}
			/>
		{:else}
			<Input
				id={inputId}
				maxlength={100}
				class="bg-layer-2"
				bind:value={draft[f.key] as string | null | undefined}
			/>
		{/if}
	</div>
{/snippet}

{#snippet deviceField(type: LinkableCard)}
	{@const linked = editor.draft.linked}
	<div class="flex min-w-0 flex-col gap-2 @md:col-span-2">
		<!-- Linked to a device that was since deleted: the typed model shows, as on the card. -->
		{#if changing}
			<label for="ce-{id}-model" class="text-label">{t("profile.field.model")}</label>
			<DevicePicker
				{type}
				devices={catalog}
				inputId="ce-{id}-model"
				inputClass="bg-layer-2"
				autoOpen
				pinned={draft.device_id ?? undefined}
				bind:query={changeQuery}
				onFocus={() => fetchCatalog(type)}
				onPick={(device) => {
					pickDevice(editor.draft, device);
					changing = false;
				}}
				onKeepTyped={() => {
					replaceWithTyped(editor.draft, changeQuery.trim());
					changing = false;
				}}
				onDismiss={() => (changing = false)}
			/>
		{:else if draft.device_id && editor.draft.linked}
			<span class="text-label">{t("profile.field.model")}</span>
			<div class="flex items-center gap-3 rounded-md bg-layer-2 p-2">
				<div
					class="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-layer-4 text-text-muted"
				>
					{#if linked?.image_url}
						<img src={linked.image_url} alt="" class="size-full object-contain" />
					{:else}
						<Icon name={DEVICE_ICONS[type]} class="size-5" />
					{/if}
				</div>
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<FadeText text={linked?.name ?? draft.model ?? ""} class="text-body-strong" />
					<span class="text-caption text-text-muted">{t("profile.editor.from_catalog")}</span>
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
			<label for="ce-{id}-model" class="text-label">{t("profile.field.model")}</label>
			<DevicePicker
				{type}
				devices={catalog}
				inputId="ce-{id}-model"
				inputClass="bg-layer-2"
				bind:query={() => draft.model ?? "", (value) => typeModel(editor.draft, value)}
				onFocus={() => fetchCatalog(type)}
				onPick={(device) => pickDevice(editor.draft, device)}
				onKeepTyped={() => keepTyped(editor.draft)}
			/>
		{/if}
	</div>
{/snippet}

<section
	aria-labelledby="ce-{id}"
	class="@container flex flex-col gap-4 rounded-lg bg-layer-1 p-4 ring-1 ring-layer-3"
>
	<header class="flex items-center gap-3">
		<div
			class="flex size-8 shrink-0 items-center justify-center rounded-md bg-layer-2 text-accent-color"
		>
			<Icon name={info.icon} class="size-4" />
		</div>
		<h3 id="ce-{id}" class="min-w-0 flex-1 text-card-title text-accent-color">{t(info.title)}</h3>
		<!-- Empties the card; the bar's Reset brings it back, so it asks nothing. -->
		<Button
			variant="ghost"
			size="sm"
			class="text-text-muted"
			onclick={() => {
				clearCard(editor.draft);
				// A main input with no card would come back as "Main input" on the next mouse added.
				if (id === "mouse") main.set("mouse", false);
			}}
		>
			{t("profile.editor.clear")}
		</Button>
	</header>

	<form
		class="grid grid-cols-1 gap-3 @md:grid-cols-2"
		onsubmit={(e) => {
			e.preventDefault();
			guard.save();
		}}
	>
		{#if id === "mouse"}
			<SwitchField
				id="ce-mouse-main"
				label={t("profile.editor.main_input")}
				class="@md:col-span-2"
				bind:checked={() => main.is("mouse"), (on) => main.set("mouse", on)}
			/>
		{/if}

		{#if id === "in_game"}
			<!-- The main client decides the frame limiter's options. Clicking the picked one again
			     unpicks it, and the frame limiter goes back to free text. -->
			<div class="flex min-w-0 flex-col gap-2 @md:col-span-2">
				<span class="text-label" id="ce-client-label">{t("profile.editor.main_client")}</span>
				<ToggleGroup.Root
					type="single"
					aria-labelledby="ce-client-label"
					bind:value={
						() => draft.client ?? "",
						(value) => {
							const client = (value || null) as Client | null;
							draft.client = client;
							draft.frame_limiter = limiterForClient(client, draft.frame_limiter);
						}
					}
					spacing={4}
					class="w-fit gap-1 rounded-md bg-layer-2 p-1"
				>
					{#each Object.entries(CLIENT_LABELS) as [value, label] (value)}
						<ToggleGroup.Item
							{value}
							class="h-9 px-4 text-body text-text-muted hover:bg-layer-3 hover:text-text data-[state=on]:bg-layer-4 data-[state=on]:text-body-strong data-[state=on]:text-text min-[900px]:h-7"
						>
							{label}
						</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			</div>
		{/if}

		{#each fields as f (f.key)}
			{#if f.key === "model" && isLinkable(id)}
				{@render deviceField(id)}
			{:else if f.key === "color" && picksColor(editor.draft.linked)}
				{@const linked = editor.draft.linked}
				{@const picked = findColor(linked, draft.color)}
				<div class="flex min-w-0 flex-col gap-2">
					<span class="text-label" id="ce-{id}-color-label">{t("profile.field.color")}</span>
					<!-- A stored color the device doesn't list shows as unpicked (it's ignored). -->
					<Select.Root
						type="single"
						bind:value={() => picked?.name ?? "", (v) => (draft.color = v || null)}
					>
						<Select.Trigger
							class="bg-layer-2 hover:bg-layer-3 data-[state=open]:bg-layer-3"
							aria-labelledby="ce-{id}-color-label"
						>
							{picked?.name ?? t("profile.field.not_set")}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="">{t("profile.field.not_set")}</Select.Item>
							{#each linked?.colors ?? [] as color (color.name)}
								<Select.Item value={color.name}>
									<span
										class="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-layer-4"
										aria-hidden="true"
									>
										{#if color.image_url ?? linked?.image_url}
											<img
												src={color.image_url ?? linked?.image_url}
												alt=""
												class="size-full object-contain"
											/>
										{/if}
									</span>
									{color.name}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
			{:else if f.key === "frame_limiter" && draft.client}
				<div class="flex min-w-0 flex-col gap-2">
					<span class="text-label" id="ce-limiter-label">{t("public.setup.frame_limiter")}</span>
					<Select.Root
						type="single"
						bind:value={() => draft.frame_limiter ?? "", (v) => (draft.frame_limiter = v || null)}
					>
						<Select.Trigger
							class="bg-layer-2 hover:bg-layer-3 data-[state=open]:bg-layer-3"
							aria-labelledby="ce-limiter-label"
						>
							{draft.frame_limiter || t("profile.field.not_set")}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="">{t("profile.field.not_set")}</Select.Item>
							{#each FRAME_LIMITERS[draft.client] as option (option)}
								<Select.Item value={option}>{option}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
			{:else}
				{@render field(f)}
			{/if}
		{/each}

		{#if id === "keyboard"}
			<SwitchField
				id="ce-rt"
				label={t("public.setup.rapid_trigger")}
				bind:checked={() => rtOn(editor.draft), (on) => setRt(editor.draft, on)}
			/>
			{#if editor.draft.rt === "enabled"}
				{@render field({
					key: "rt_press",
					label: editor.draft.splitRelease
						? "profile.editor.rt_press"
						: "profile.editor.rt_distance",
					unit: "mm",
					number: true
				})}
				<SwitchField
					id="ce-split-release"
					label={t("profile.editor.split_release")}
					bind:checked={editor.draft.splitRelease}
				/>
				{#if editor.draft.splitRelease}
					{@render field({
						key: "rt_release",
						label: "profile.editor.rt_release",
						unit: "mm",
						number: true
					})}
				{/if}
			{/if}
			<KeybindInput bind:slots={editor.draft.osuKeys} />
		{/if}

		{#if id === "in_game"}
			<SwitchField
				id="ce-raw-input"
				label={t("public.setup.raw_input")}
				bind:checked={() => rawInputOn(editor.draft), (on) => setRawInput(editor.draft, on)}
			/>
		{/if}

		{#if id === "pc"}
			<fieldset class="flex flex-col gap-2 @md:col-span-2">
				<legend class="mb-2 text-label">{t("public.setup.storage")}</legend>
				{#each draft.storage ?? [] as drive, i (i)}
					<div class="flex gap-2">
						<Select.Root type="single" bind:value={drive.kind}>
							<Select.Trigger
								class="w-32 shrink-0 bg-layer-2 hover:bg-layer-3 data-[state=open]:bg-layer-3"
								aria-label={t("profile.editor.drive_type", { n: i + 1 })}
							>
								{STORAGE_LABELS[drive.kind]}
							</Select.Trigger>
							<Select.Content>
								{#each Object.entries(STORAGE_LABELS) as [kind, label] (kind)}
									<Select.Item value={kind}>{label}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
						<Input
							aria-label={t("profile.editor.drive_name", { n: i + 1 })}
							placeholder="Samsung 990 Pro 2TB"
							maxlength={100}
							class="bg-layer-2"
							bind:value={drive.name}
						/>
						<Button
							variant="ghost"
							size="icon"
							aria-label={t("profile.editor.drive_remove", { n: i + 1 })}
							onclick={() => draft.storage?.splice(i, 1)}
						>
							<Icon name="x" class="size-4" />
						</Button>
					</div>
				{/each}
				{#if (draft.storage?.length ?? 0) < MAX_DRIVES}
					<Button
						variant="secondary"
						class="self-start"
						onclick={() => (draft.storage ??= []).push({ kind: "nvme", name: "" })}
					>
						<Icon name="plus" class="size-4" />
						{t("profile.editor.add_drive")}
					</Button>
				{/if}
			</fieldset>
		{/if}
	</form>
</section>
