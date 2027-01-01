<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";

	let { failed, onretry }: { failed: boolean; onretry: () => void } = $props();
</script>

{#if failed}
	<div class="flex flex-wrap items-center gap-4 rounded-lg bg-layer-2 p-4">
		<p role="alert" class="min-w-0 flex-1 text-body text-text-muted">
			{t("profile.settings.load_failed")}
		</p>
		<Button
			variant="secondary"
			class="min-h-11 bg-layer-3 hover:bg-layer-4 min-[900px]:min-h-8"
			onclick={onretry}
		>
			{t("profile.settings.retry")}
		</Button>
	</div>
{:else}
	<!-- The shape of a SettingsGroup (title, description, rows), so nothing jumps when it arrives. -->
	<div
		class="flex flex-col gap-2 motion-safe:animate-pulse"
		aria-hidden="true"
		data-own-page-placeholder
	>
		<div class="flex flex-col gap-1">
			<span class="w-24 rounded-sm bg-layer-2 text-caption">&nbsp;</span>
			<span class="w-56 max-w-full rounded-sm bg-layer-2 text-caption">&nbsp;</span>
		</div>
		<div class="flex flex-col rounded-lg bg-layer-2 [&>*+*]:shadow-[0_-1px_0_0_var(--layer-3)]">
			{#each [1, 2] as row (row)}
				<div class="flex min-h-14 items-center gap-4 p-4">
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<span class="w-40 max-w-full rounded-sm bg-layer-3 text-body-strong">&nbsp;</span>
						<span class="w-56 max-w-full rounded-sm bg-layer-3 text-caption">&nbsp;</span>
					</div>
					<span class="h-11 w-18 shrink-0 rounded-md bg-layer-3 min-[900px]:h-8"></span>
				</div>
			{/each}
		</div>
	</div>
{/if}
