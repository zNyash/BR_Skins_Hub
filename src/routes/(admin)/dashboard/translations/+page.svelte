<script lang="ts">
	import { onMount } from "svelte";
	import { toast } from "svelte-sonner";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { Switch } from "@brskins/ui/primitives/switch";
	import FilterChips from "$comp/search/filter-chips.svelte";
	import {
		buildLines,
		groupByArea,
		hasWaitingFix,
		searchLines,
		searchRows,
		unusedRows,
		type Line
	} from "$lib/i18n/review";
	import { t } from "$lib/i18n/t.svelte";
	import EmptyState from "../components/empty-state.svelte";
	import { can } from "$convex/lib/roles";
	import { resetFix } from "./actions";
	import LineRow from "./line-row.svelte";
	import PublishBar from "./publish-bar.svelte";
	import { readSaved, topVisibleKey, writeSaved } from "./scroll-memory";
	import PageFrame from "../components/page-frame.svelte";

	let { data } = $props();

	type Filter = "untranslated" | "waiting" | "out_of_date" | "unused";
	const FILTERS: Filter[] = ["untranslated", "waiting", "out_of_date", "unused"];

	let query = $state("");
	let filter = $state<Filter | null>(null);
	let editEnglish = $state(false);

	const lines = $derived(buildLines(data.rows));
	const unused = $derived(unusedRows(data.rows));
	const names = $derived(Object.fromEntries(data.names.map((n) => [n.osu_id, n.name])));
	const nameOf = (osuId: number) => names[osuId] ?? t("translations.osu_id", { id: osuId });

	const matches = (line: Line, f: Filter) =>
		f === "waiting" ? hasWaitingFix(line) : line.status === f;

	const chips = $derived(
		FILTERS.map((f) => ({
			id: f,
			label: t(`translations.filter.${f}`),
			count: f === "unused" ? unused.length : lines.filter((l) => matches(l, f)).length
		}))
	);

	const shown = $derived(
		searchLines(
			filter && filter !== "unused" ? lines.filter((l) => matches(l, filter!)) : lines,
			query
		)
	);

	// Grouped by area (the key's first segment), in dictionary order.
	const groups = $derived(groupByArea(shown));
	const shownUnused = $derived(searchRows(unused, query));

	// Remembers the line at the top of the scroll area, by key, so the spot survives fixes, filters
	// and new lines. Restored once per visit.
	let scroller = $state<HTMLElement>();
	let saveTimer: ReturnType<typeof setTimeout> | undefined;

	function save() {
		clearTimeout(saveTimer);
		if (!scroller || filter === "unused") return;
		const top = scroller.getBoundingClientRect().top;
		const rows = [...scroller.querySelectorAll<HTMLElement>("[data-key]")].map((el) => ({
			key: el.dataset.key!,
			top: el.getBoundingClientRect().top - top
		}));
		writeSaved(topVisibleKey(rows, 0));
	}

	function onscroll() {
		clearTimeout(saveTimer);
		saveTimer = setTimeout(save, 200);
	}

	onMount(() => {
		const key = readSaved();
		const el = key ? scroller?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`) : null;
		if (scroller && el) {
			scroller.scrollTo({
				top:
					el.getBoundingClientRect().top -
					scroller.getBoundingClientRect().top +
					scroller.scrollTop,
				behavior: "instant"
			});
		}
		return () => clearTimeout(saveTimer);
	});

	let deleting = $state<string | null>(null);
	async function deleteUnused(key: string, locale: "en" | "pt") {
		deleting = `${key}:${locale}`;
		try {
			await resetFix(key, locale);
			toast.success(t("translations.deleted"));
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			deleting = null;
		}
	}
</script>

<svelte:window onpagehide={save} />

<PageFrame
	bind:ref={scroller}
	{onscroll}
	title={t("translations.title")}
	intro={t("translations.intro")}
>
	{#snippet actions()}
		{#if can(data.user?.role, "translations.publish")}
			<PublishBar hasFixes={lines.some(hasWaitingFix)} />
		{/if}
	{/snippet}
	<div class="flex flex-col gap-3">
		<div class="flex flex-wrap items-center gap-4">
			<div class="relative min-w-60 flex-1">
				<Icon
					name="search"
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
				/>
				<Input
					type="search"
					class="bg-layer-1 pl-9"
					placeholder={t("translations.search")}
					aria-label={t("translations.search")}
					bind:value={query}
				/>
			</div>
			<label class="flex items-center gap-2 text-body">
				<Switch bind:checked={editEnglish} size="sm" />
				{t("translations.edit_english")}
			</label>
		</div>
		<FilterChips
			label={t("translations.filter_label")}
			{chips}
			value={filter}
			total={lines.length}
			onchange={(id) => (filter = id as Filter | null)}
		/>
	</div>

	{#if filter === "unused"}
		{#if shownUnused.length}
			<p class="text-body text-text-muted">{t("translations.unused_intro")}</p>
			<ul class="flex flex-col gap-2">
				{#each shownUnused as row (`${row.key}:${row.locale}`)}
					<li class="flex flex-wrap items-center gap-3 rounded-lg bg-layer-1 p-4">
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<code class="font-mono text-caption break-all text-text-muted">
								{row.key} · {row.locale}
							</code>
							<p class="text-body break-words">{row.text}</p>
						</div>
						<Button
							size="sm"
							variant="ghost"
							disabled={deleting !== null}
							onclick={() => deleteUnused(row.key, row.locale)}
						>
							<Icon name="trash-2" />
							{t("translations.delete")}
						</Button>
					</li>
				{/each}
			</ul>
		{:else}
			<EmptyState icon="languages" title={t("translations.empty")} />
		{/if}
	{:else}
		{#each groups as [area, areaLines] (area)}
			<section class="flex flex-col gap-3">
				<h2 class="flex items-baseline gap-2 text-section-title">
					<span class="font-mono">{area}</span>
					<span class="text-caption text-text-muted tabular-nums">{areaLines.length}</span>
				</h2>
				{#each areaLines as line (line.key)}
					<LineRow {line} {editEnglish} {nameOf} />
				{/each}
			</section>
		{:else}
			<EmptyState icon="languages" title={t("translations.empty")} />
		{/each}
	{/if}
</PageFrame>
