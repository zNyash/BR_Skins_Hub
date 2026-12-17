<script lang="ts">
	import { MAX_COLORS, MAX_COLOR_NAME } from "$convex/lib/devices";
	import { t } from "$lib/i18n/t.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { cn } from "@brskins/ui/utils";
	import { revokePreviews, type ImageItem } from "../../skin-images";
	import { newColor, type ColorDraft } from "./device-fields";
	import ImageField from "./image-field.svelte";

	// A mouse's or keyboard's photos, one per color. The tiles pick which color the editor below
	// shows; the first color is the default photo.
	let {
		colors = $bindable(),
		processing = $bindable(false),
		deviceName
	}: { colors: ColorDraft[]; processing?: boolean; deviceName: string } = $props();

	const guard = useGuard();

	let selectedKey = $state<string | undefined>();
	// Nothing picked yet, or Reset replaced the colors: the default color.
	const selected = $derived(colors.find((c) => c.key === selectedKey) ?? colors[0]);
	const index = $derived(colors.indexOf(selected));
	// Switching mid background-removal would drop its result.
	const locked = $derived(guard.saving || processing);

	const src = (image: ImageItem | null) =>
		image ? (image.kind === "url" ? image.url : image.preview) : undefined;
	const tileName = (c: ColorDraft, i: number) =>
		c.name.trim() ||
		(colors.length === 1
			? t("dashboard.devices.only_photo")
			: t("dashboard.devices.color_n", { n: i + 1 }));

	function add() {
		const color = newColor();
		colors.push(color);
		selectedKey = color.key;
	}

	function makeDefault() {
		const color = selected;
		colors.splice(index, 1);
		colors.unshift(color);
	}

	function remove() {
		const i = index;
		const [color] = colors.splice(i, 1);
		revokePreviews([color.image]);
		selectedKey = colors[Math.max(0, i - 1)].key;
	}
</script>

<section class="flex flex-col gap-4" aria-labelledby="device-colors">
	<div class="flex min-w-0 flex-col gap-1">
		<span id="device-colors" class="text-label">{t("dashboard.devices.colors")}</span>
		<span class="text-caption text-text-muted">{t("dashboard.devices.colors_hint")}</span>
	</div>

	<div class="flex flex-wrap gap-2">
		{#each colors as color, i (color.key)}
			{@const active = color === selected}
			<button
				type="button"
				class={cn(
					"flex w-24 flex-col gap-2 rounded-lg p-2 text-left transition-colors duration-fast disabled:opacity-60",
					active ? "bg-layer-3 ring-2 ring-accent-color" : "bg-layer-2 hover:bg-layer-3"
				)}
				aria-pressed={active}
				disabled={locked && !active}
				onclick={() => (selectedKey = color.key)}
			>
				<span
					class="relative flex h-16 items-center justify-center overflow-hidden rounded-sm bg-layer-1 text-text-muted"
				>
					{#if src(color.image)}
						<img src={src(color.image)} alt="" class="size-full object-contain" />
					{:else}
						<Icon name="image-up" class="size-5" />
					{/if}
					{#if i === 0 && colors.length > 1}
						<span
							class="absolute top-1 left-1 flex size-5 items-center justify-center rounded-sm bg-surface/80 text-accent-color"
							title={t("dashboard.devices.default_color")}
						>
							<Icon name="star" class="size-3" />
						</span>
					{/if}
				</span>
				<span class={cn("truncate text-caption", !color.name.trim() && "text-text-muted")}>
					{tileName(color, i)}
					{#if i === 0 && colors.length > 1}
						<span class="sr-only">({t("dashboard.devices.default_color")})</span>
					{/if}
				</span>
			</button>
		{/each}
		{#if colors.length < MAX_COLORS}
			<button
				type="button"
				class="flex min-h-26 w-24 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-layer-5 p-2 text-caption text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text disabled:opacity-60"
				disabled={locked}
				onclick={add}
			>
				<Icon name="plus" class="size-4" />
				{t("dashboard.devices.add_color")}
			</button>
		{/if}
	</div>

	{#if selected}
		<div class="flex flex-col gap-4 rounded-lg p-4 ring-1 ring-layer-3">
			<div class="flex flex-wrap items-end gap-2">
				<div class="flex min-w-48 flex-1 flex-col gap-2">
					<label for="color-name" class="text-label">{t("dashboard.devices.color_name")}</label>
					<Input
						id="color-name"
						class="h-11 bg-layer-2 min-[900px]:h-9"
						maxlength={MAX_COLOR_NAME}
						placeholder={t("dashboard.devices.color_placeholder")}
						bind:value={selected.name}
					/>
				</div>
				{#if index > 0}
					<Button
						variant="secondary"
						class="h-11 min-[900px]:h-9"
						disabled={guard.saving}
						onclick={makeDefault}
					>
						<Icon name="star" class="size-4" />
						{t("dashboard.devices.make_default")}
					</Button>
				{/if}
				{#if colors.length > 1}
					<Button
						variant="ghost"
						class="h-11 text-text-muted hover:text-error min-[900px]:h-9"
						disabled={locked}
						onclick={remove}
					>
						<Icon name="trash" class="size-4" />
						{t("dashboard.devices.remove_color")}
					</Button>
				{/if}
			</div>
			{#if colors.length === 1}
				<p class="text-caption text-text-muted">{t("dashboard.devices.name_optional")}</p>
			{/if}
			{#key selected.key}
				<ImageField
					bind:image={selected.image}
					bind:processing
					deviceName={selected.name.trim() ? `${deviceName} (${selected.name.trim()})` : deviceName}
					label={t("dashboard.devices.color_photo")}
					empty={index === 0
						? t("dashboard.devices.no_image")
						: t("dashboard.devices.no_color_photo")}
				/>
			{/key}
		</div>
	{/if}
</section>
