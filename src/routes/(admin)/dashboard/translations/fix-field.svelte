<script lang="ts">
	import { toast } from "svelte-sonner";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { Button } from "@brskins/ui/primitives/button";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { intlLocale, type Locale } from "$lib/i18n/core";
	import type { HistoryEntry } from "$lib/i18n/review";
	import { locale as siteLocale, t } from "$lib/i18n/t.svelte";
	import { resetFix, restoreFix, saveFix } from "./actions";

	let {
		lineKey,
		lang,
		label,
		repo,
		fixed,
		history,
		editable,
		stale,
		nameOf
	}: {
		lineKey: string;
		lang: Locale;
		label: string;
		/** The text in the repo dictionary. */
		repo: string;
		/** The fix the repo doesn't have yet, if any. */
		fixed: string | undefined;
		history: HistoryEntry[];
		editable: boolean;
		/** The repo text changed since this fix was made. */
		stale: boolean;
		nameOf: (osuId: number) => string;
	} = $props();

	const current = $derived(fixed ?? repo);
	// Follows the saved text until edited; a save or reset reloads `current` and resets it.
	let draft = $derived(current);
	let busy = $state(false);
	const dirty = $derived(draft !== current);
	const id = $props.id();

	async function run(action: () => Promise<void>, done: string) {
		busy = true;
		try {
			await action();
			toast.success(done);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}

	const save = () => run(() => saveFix(lineKey, lang, draft), t("translations.saved"));

	async function reset() {
		const ok = await askConfirm({
			title: t("translations.reset_title"),
			description: t("translations.reset_text"),
			confirmLabel: t("translations.reset"),
			cancelLabel: t("common.cancel"),
			destructive: true
		});
		if (ok) await run(() => resetFix(lineKey, lang), t("translations.reset_done"));
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && dirty && !busy) {
			event.preventDefault();
			save();
		}
		if (event.key === "Escape" && dirty) {
			event.preventDefault();
			// Undoing the typing shouldn't also close a drawer or dialog around the page.
			event.stopPropagation();
			draft = current;
		}
	}
</script>

<div class="flex min-w-0 flex-col gap-2">
	<label for={id} class="text-caption text-text-muted">{label}</label>
	{#if editable}
		<Textarea
			{id}
			bind:value={draft}
			{onkeydown}
			lang={lang === "pt" ? "pt-BR" : "en"}
			placeholder={t("translations.missing")}
			class="min-h-11 bg-layer-2"
			disabled={busy}
		/>
	{:else}
		<p {id} class="rounded-md bg-layer-2 px-3 py-2 text-body whitespace-pre-wrap" lang="en">
			{current}
		</p>
	{/if}
	{#if fixed !== undefined && fixed !== repo}
		<p class="text-caption text-text-muted">
			{t("translations.original", { text: repo || "—" })}
		</p>
	{/if}
	{#if dirty || stale || fixed !== undefined || history.length}
		<div class="flex flex-wrap items-center gap-2">
			{#if dirty}
				<Button size="sm" onclick={save} disabled={busy}>{t("common.save")}</Button>
				<Button size="sm" variant="ghost" onclick={() => (draft = current)} disabled={busy}>
					{t("translations.undo")}
				</Button>
			{:else if stale && fixed !== undefined}
				<!-- Saving the same text re-bases the fix on the new original, so it's no longer out of date. -->
				<Button size="sm" onclick={save} disabled={busy}>
					<Icon name="check" />
					{t("translations.still_fits")}
				</Button>
			{/if}
			{#if fixed !== undefined && !dirty}
				<Button size="sm" variant="ghost" onclick={reset} disabled={busy}>
					<Icon name="rotate-ccw" />
					{t("translations.reset")}
				</Button>
			{/if}
			{#if history.length && !dirty}
				<Popover hover={false} class="flex w-80 max-w-[90vw] flex-col gap-1 p-2">
					{#snippet trigger(props)}
						<Button {...props} size="sm" variant="ghost" disabled={busy}>
							<Icon name="history" />
							{t("translations.history")}
							<span class="text-caption tabular-nums">{history.length}</span>
						</Button>
					{/snippet}
					<ol class="flex flex-col gap-1">
						{#each history as version, index (index)}
							<li class="flex items-start gap-2 rounded-md p-2 hover:bg-layer-3">
								<div class="flex min-w-0 flex-1 flex-col gap-1">
									<p class="text-body break-words whitespace-pre-wrap">{version.text}</p>
									<p class="text-caption text-text-muted">
										{nameOf(version.by)} ·
										<RelativeTime
											timestamp={version.at}
											locale={intlLocale(siteLocale())}
											justNowLabel={t("common.just_now")}
										/>
									</p>
								</div>
								<Button
									size="sm"
									variant="ghost"
									disabled={busy}
									onclick={() =>
										run(() => restoreFix(lineKey, lang, index), t("translations.restored"))}
								>
									{t("translations.restore")}
								</Button>
							</li>
						{/each}
					</ol>
				</Popover>
			{/if}
		</div>
	{/if}
</div>
