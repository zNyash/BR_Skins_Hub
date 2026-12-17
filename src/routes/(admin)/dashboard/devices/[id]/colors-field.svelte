<script lang="ts">
	import { MAX_COLORS, MAX_COLOR_NAME } from "$convex/lib/devices";
	import { t } from "$lib/i18n/t.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { revokePreviews } from "../../skin-images";
	import { newColor, type ColorDraft } from "./device-fields";
	import ImageField from "./image-field.svelte";

	// `busy`: each row's background removal, by key; the form waits for all of them before saving.
	let {
		colors = $bindable(),
		busy = $bindable(),
		deviceName
	}: { colors: ColorDraft[]; busy: Record<string, boolean>; deviceName: string } = $props();

	const guard = useGuard();

	function remove(i: number) {
		const [color] = colors.splice(i, 1);
		revokePreviews([color.image]);
		delete busy[color.key];
	}
</script>

<section class="flex flex-col gap-4" aria-labelledby="device-colors">
	<div class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 flex-col gap-1">
			<span id="device-colors" class="text-label">{t("dashboard.devices.colors")}</span>
			<span class="text-caption text-text-muted">{t("dashboard.devices.colors_hint")}</span>
		</div>
		{#if colors.length < MAX_COLORS}
			<Button
				variant="secondary"
				class="min-[900px]:h-8"
				disabled={guard.saving}
				onclick={() => colors.push(newColor())}
			>
				<Icon name="plus" class="size-4" />
				{t("dashboard.devices.add_color")}
			</Button>
		{/if}
	</div>

	{#each colors as color, i (color.key)}
		<div class="flex flex-col gap-4 rounded-md p-4 ring-1 ring-layer-3">
			<div class="flex items-end gap-2">
				<div class="flex min-w-0 flex-1 flex-col gap-2">
					<label for="color-{color.key}" class="text-label">
						{t("dashboard.devices.color_name")}
					</label>
					<Input
						id="color-{color.key}"
						class="h-11 bg-layer-2 min-[900px]:h-9"
						maxlength={MAX_COLOR_NAME}
						placeholder={t("dashboard.devices.color_placeholder")}
						bind:value={color.name}
					/>
				</div>
				<Button
					variant="ghost"
					size="icon"
					class="text-error hover:text-error"
					aria-label={t("dashboard.devices.remove_color", {
						name: color.name.trim() || t("dashboard.devices.color_n", { n: i + 1 })
					})}
					disabled={guard.saving}
					onclick={() => remove(i)}
				>
					<Icon name="trash" class="size-4" />
				</Button>
			</div>
			<ImageField
				bind:image={color.image}
				bind:processing={() => busy[color.key] ?? false, (on) => (busy[color.key] = on)}
				deviceName={color.name.trim() ? `${deviceName} (${color.name.trim()})` : deviceName}
				label={t("dashboard.devices.color_photo")}
				empty={t("dashboard.devices.no_color_photo")}
				pageDrop={false}
			/>
		</div>
	{:else}
		<p class="rounded-md bg-layer-2 p-4 text-center text-body text-text-muted">
			{t("dashboard.devices.no_colors")}
		</p>
	{/each}
</section>
