<script lang="ts">
	import { bioReference } from "$lib/bio/reference";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Popover from "@brskins/ui/primitives/popover";

	let { onInsert }: { onInsert: (text: string) => void } = $props();

	let open = $state(false);
	/** The example to insert once the popover has closed: its focus trap would keep the editor from
	 *  taking focus before that. */
	let pending: string | null = null;
	const groups = $derived(bioReference(t));
</script>

{#snippet ours()}
	<span class="rounded-sm bg-layer-3 px-1 text-caption text-accent-color">
		{t("profile.bio_editor.ours")}
	</span>
{/snippet}

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="sm">
				<Icon name="book-open" />{t("profile.bio_editor.help")}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		onCloseAutoFocus={(e) => {
			if (pending === null) return;
			e.preventDefault();
			onInsert(pending);
			pending = null;
		}}
		class="flex max-h-[min(70vh,var(--bits-popover-content-available-height))] w-[min(28rem,calc(100vw-2rem))] flex-col gap-4 overflow-y-auto overscroll-contain p-4"
	>
		<p class="text-caption text-text-muted">{t("profile.bio_editor.help_intro")}</p>
		{#each groups as group (group.title)}
			<section class="flex flex-col gap-4">
				<h3 class="text-card-title">{group.title}</h3>
				{#each group.tags as doc (doc.tag)}
					<div class="flex flex-col gap-2 rounded-md bg-layer-2 p-3">
						<div class="flex flex-wrap items-center gap-2">
							<span class="font-mono text-body-strong">{doc.tag}</span>
							{#if doc.ours}{@render ours()}{/if}
						</div>
						<p class="text-body text-text-muted">{doc.does}</p>
						{#if doc.settings.length}
							<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-caption">
								{#each doc.settings as setting (setting.name)}
									<dt class="font-mono text-accent-color">{setting.name}</dt>
									<dd class="text-text-muted">
										{setting.options}
										{#if setting.ours && !doc.ours}{@render ours()}{/if}
									</dd>
								{/each}
							</dl>
						{/if}
						<pre
							class="rounded-sm bg-layer-3 px-2 py-1 font-mono text-caption whitespace-pre-wrap">{doc.example}</pre>
						<Button
							variant="secondary"
							size="xs"
							class="self-start"
							onclick={() => {
								pending = doc.example;
								open = false;
							}}
						>
							<Icon name="plus" />{t("profile.bio_editor.insert")}
						</Button>
					</div>
				{/each}
			</section>
		{/each}
	</Popover.Content>
</Popover.Root>
