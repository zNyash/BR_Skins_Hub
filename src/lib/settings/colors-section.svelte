<script lang="ts">
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Button } from "@brskins/ui/primitives/button";
	import { Slider } from "@brskins/ui/primitives/slider";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { SettingsGroup, SettingsRow } from "@brskins/ui/settings";
	import { intensityEffect } from "$lib/theme/player-theme";
	import { SITE_HUE } from "$lib/theme-color";
	import { MAX_INTENSITY } from "$convex/lib/intensity";
	import type { ColorsDraft } from "./drafts.svelte";

	let {
		colors,
		onEditTheme
	}: {
		colors: ColorsDraft;
		onEditTheme: (opts: { fresh: boolean }) => void;
	} = $props();

	const draft = $derived(colors.draft);
	const themeInfo = $derived(page.data.page_theme);
	// With a removal pending, the page already previews without the theme, and the sheet would
	// start from the site default.
	const showTheme = $derived(page.data.page_look.theme !== null && !draft.removed);
	const percent = $derived(Math.round(draft.chroma * 100));
	const effect = $derived(showTheme ? intensityEffect(page.data.page_look.theme!) : "all");
	const followsSite = $derived(draft.hue === null && draft.chroma === 1 && !showTheme);

	function useSiteLook() {
		draft.hue = null;
		draft.chroma = 1;
		if (page.data.page_look.theme !== null) draft.removed = true;
	}

	function customThemeNote() {
		if (!showTheme) return t("profile.settings.theme.none");
		if (!themeInfo?.copied_from_name) return undefined;
		return t("profile.theme.based_on", { name: themeInfo.copied_from_name });
	}
</script>

<SettingsGroup
	title={t("profile.settings.color.title")}
	description={t("profile.settings.color.text")}
>
	<!-- The picker brings its own label; it reads like the other rows' labels, on layer-3 fields. -->
	<div
		class="flex flex-col gap-4 p-4 [&_input[type=number]]:bg-layer-3 [&>span:first-child]:text-body-strong"
	>
		<HuePicker
			label={t("common.hue")}
			hueLabel={t("common.hue")}
			hueValueLabel={t("common.hue_value")}
			value={draft.hue ?? SITE_HUE}
			onPreview={(hue) => (draft.hue = hue)}
			onPick={(hue) => (draft.hue = hue)}
		/>
	</div>
	<div class="flex flex-col gap-4 p-4">
		<div class="flex flex-col gap-1">
			<span class="text-body-strong">{t("profile.theme.intensity")}</span>
			<span class="text-caption text-text-muted">{t("profile.settings.intensity_text")}</span>
			{#if effect === "some"}
				<span class="text-caption text-text-muted">{t("profile.settings.intensity_manual")}</span>
			{:else if effect === "none"}
				<span class="text-caption text-text-muted">{t("profile.settings.intensity_none")}</span>
			{/if}
		</div>
		<div class="flex items-center gap-4">
			<!-- mb-5 keeps room for the "default" mark under the track. -->
			<div class="relative mb-5 flex-1">
				<Slider
					type="single"
					thumbLabel={t("profile.theme.intensity")}
					value={percent}
					min={0}
					max={MAX_INTENSITY * 100}
					step={5}
					onValueChange={(next) => (draft.chroma = next / 100)}
				/>
				<!-- The thumb stays inside the track, so value v sits at 8px (half the thumb) plus
				     v/max of the rest. -->
				<span
					class="pointer-events-none absolute top-full flex -translate-x-1/2 flex-col items-center text-caption text-text-muted"
					style:left="calc(8px + (100% - 16px) * {1 / MAX_INTENSITY})"
					aria-hidden="true"
				>
					<span class="h-1 w-px bg-text-muted"></span>
					{t("theme.panel.intensity_default")}
				</span>
			</div>
			<span class="w-12 shrink-0 text-right text-body text-text-muted tabular-nums">{percent}%</span
			>
		</div>
	</div>
</SettingsGroup>

<SettingsGroup
	title={t("profile.settings.theme.title")}
	description={t("profile.settings.theme.text")}
>
	<SettingsRow label={t("profile.settings.theme.custom")} description={customThemeNote()}>
		<Button onclick={() => onEditTheme({ fresh: draft.removed })}>
			{showTheme ? t("profile.settings.theme.edit") : t("profile.theme.create")}
		</Button>
	</SettingsRow>
	<SettingsRow
		label={t("profile.settings.theme.site")}
		description={followsSite
			? t("profile.settings.theme.site_on")
			: t("profile.settings.theme.site_text")}
	>
		<Button
			variant="secondary"
			class="bg-layer-3 hover:bg-layer-4"
			disabled={followsSite}
			onclick={useSiteLook}
		>
			{t("profile.settings.theme.site")}
		</Button>
	</SettingsRow>
	{#if showTheme}
		<SettingsRow
			id="theme-copyable"
			label={t("profile.theme.copyable")}
			description={t("profile.settings.theme.copy_text")}
		>
			<Switch
				id="theme-copyable"
				aria-describedby="theme-copyable-description"
				checked={draft.copyable}
				onCheckedChange={(on) => (draft.copyable = on)}
			/>
		</SettingsRow>
		<SettingsRow
			label={t("profile.theme.remove")}
			description={t("profile.settings.theme.remove_text")}
		>
			<Button
				variant="secondary"
				class="bg-layer-3 hover:bg-layer-4"
				onclick={() => (draft.removed = true)}
			>
				{t("profile.theme.remove")}
			</Button>
		</SettingsRow>
	{/if}
</SettingsGroup>
