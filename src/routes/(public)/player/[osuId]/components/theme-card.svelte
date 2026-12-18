<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidateAll } from "$app/navigation";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import { lookPreview } from "$lib/look-preview.svelte";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { Slider } from "@brskins/ui/primitives/slider";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Card } from "@brskins/ui/card";
	import { errorMessage, sendProfile } from "../save-profile";
	import { themeEditor } from "../theme-editor.svelte";

	let { onEditTheme }: { onEditTheme: () => void } = $props();

	const saved = $derived(page.data.page_look);
	const themeInfo = $derived(page.data.page_theme);
	const hasTheme = $derived(saved.theme !== null);

	// No saved color is not hue 0 (the site default shows), so picking red still counts as a change.
	const hue = $derived(lookPreview.value ? lookPreview.value.hue : saved.hue);
	const chroma = $derived(lookPreview.value?.chroma ?? saved.chroma);

	// The edits recolor the site at once (the root layout shows lookPreview); they're only sent
	// from the unsaved bar. A theme keeps its own colors, so only the hue previews then.
	// While the theme editor is open it owns lookPreview, so the hue goes into its draft instead.
	function preview(nextHue: number | null, nextChroma: number) {
		if (themeEditor.draft) {
			themeEditor.draft.hue = nextHue;
			return;
		}
		lookPreview.value = { hue: nextHue, chroma: hasTheme ? 1 : nextChroma, theme: saved.theme };
	}

	registerEditor({
		isDirty: () =>
			!themeEditor.open &&
			lookPreview.value !== null &&
			(hue !== saved.hue || (!hasTheme && chroma !== saved.chroma)),
		reset: () => {
			if (!themeEditor.open) lookPreview.value = null;
		},
		save: async () => {
			await sendProfile(hasTheme ? { hue } : { hue, chroma_scale: chroma });
		}
	});

	// Once the saved look is the one being previewed (after the save's reload), drop the preview.
	$effect(() => {
		if (themeEditor.open) return;
		if (lookPreview.value && hue === saved.hue && (hasTheme || chroma === saved.chroma)) {
			lookPreview.value = null;
		}
	});

	let busy = $state(false);

	// Saved right away; reloading all data shows the result (and restores the old state on failure).
	async function send(action: () => Promise<unknown>, failed: string) {
		busy = true;
		try {
			await action();
		} catch (err) {
			toast.error(errorMessage(err, failed));
		}
		await invalidateAll();
		busy = false;
	}

	const setCopyable = (copyable: boolean) =>
		send(
			() =>
				request("/api/me/theme", {
					method: "PUT",
					body: { theme: JSON.stringify(saved.theme), hue: saved.hue, copyable }
				}),
			t("profile.theme.save_failed")
		);

	async function removeTheme() {
		const confirmed = await askConfirm({
			title: t("profile.theme.remove_title"),
			description: t("profile.theme.remove_text"),
			confirmLabel: t("profile.theme.remove"),
			cancelLabel: t("common.cancel"),
			destructive: true
		});
		if (confirmed) {
			await send(
				() => request("/api/me/theme", { method: "DELETE" }),
				t("profile.theme.remove_failed")
			);
		}
	}
</script>

<Card title={t("profile.theme.title")} level={2}>
	<HuePicker
		hueLabel={t("common.hue")}
		hueValueLabel={t("common.hue_value")}
		value={hue ?? 0}
		onPreview={(next) => preview(next, chroma)}
		onPick={(next) => preview(next, chroma)}
	/>
	{#if !hasTheme && !themeEditor.open}
		<div class="flex flex-col gap-2">
			<div class="flex justify-between text-caption">
				<span>{t("profile.theme.intensity")}</span>
				<span class="text-text-muted tabular-nums">{Math.round(chroma * 100)}%</span>
			</div>
			<Slider
				type="single"
				thumbLabel={t("profile.theme.intensity")}
				value={Math.round(chroma * 100)}
				min={0}
				max={200}
				step={5}
				onValueChange={(percent) => preview(hue, percent / 100)}
			/>
		</div>
	{/if}
	<p class="text-caption text-text-muted">{t("profile.theme.hint")}</p>

	{#if themeInfo?.copied_from_name}
		<p class="text-caption text-text-muted">
			{t("profile.theme.based_on", { name: themeInfo.copied_from_name })}
		</p>
	{/if}
	<div class="flex flex-wrap gap-2">
		<Button variant="secondary" onclick={onEditTheme}>
			{hasTheme ? t("profile.theme.edit") : t("profile.theme.create")}
		</Button>
		{#if hasTheme}
			<Button variant="ghost" disabled={busy} onclick={removeTheme}>
				{t("profile.theme.remove")}
			</Button>
		{/if}
	</div>
	<!-- A stored theme that no longer parses has nothing to resend, so it can't be toggled. -->
	{#if themeInfo && hasTheme}
		<div class="flex items-center gap-4">
			<span id="theme-copyable" class="flex-1 text-body-strong">{t("profile.theme.copyable")}</span>
			<Switch
				aria-labelledby="theme-copyable"
				checked={themeInfo.copyable}
				disabled={busy}
				onCheckedChange={setCopyable}
			/>
		</div>
	{/if}
</Card>
