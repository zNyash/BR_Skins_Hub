<script lang="ts">
	import Avatar from "$comp/avatar.svelte";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { clockTime, fullDate } from "./activity-days";
	import { activitySegments, type ActivityLine } from "./activity-line";

	let { line }: { line: ActivityLine } = $props();

	const segments = $derived(activitySegments(line, t, locale()));
</script>

<!-- The links are dashboard paths from activity-line.ts; the site has no base path. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<!-- Focusable from code only: "Load more" moves the focus to the first new line. -->
<li
	tabindex="-1"
	class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-color sm:grid-cols-[auto_minmax(0,1fr)_auto]"
>
	<Avatar osuId={line.actor_osu_id} name={line.actor_name} size="xs" />
	<!-- On one line, so the formatter can't put spaces between the pieces of the sentence. -->
	<p class="pt-0.5 text-body wrap-anywhere">
		<strong class="font-semibold">{line.actor_name}</strong>
		{#each segments as segment, i (i)}{@render piece(segment)}{/each}
	</p>
	<time
		datetime={new Date(line._creationTime).toISOString()}
		title={fullDate(line._creationTime, locale())}
		class="col-start-2 pt-1 text-caption whitespace-nowrap text-text-muted tabular-nums sm:col-start-3"
	>
		{clockTime(line._creationTime, locale())}
	</time>
	{#if line.note}
		<p class="col-start-2 pt-1 text-caption wrap-anywhere text-text-muted">“{line.note}”</p>
	{/if}
</li>

{#snippet piece({ text, item, path }: (typeof segments)[number])}
	{#if path}
		<a
			href={path}
			class="font-medium underline decoration-text-muted underline-offset-4 hover:decoration-current"
			>{text}</a
		>
	{:else if item}<strong class="font-semibold">{text}</strong>{:else}{text}{/if}
{/snippet}
