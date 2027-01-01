<script lang="ts">
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { timeAgo } from "../format";

	// Loaded after the editor opens, so switching between items never waits for it. It's the form's
	// last line, so nothing below it moves when it arrives.
	let { id, updatedAt }: { id: string; updatedAt: number | undefined } = $props();

	type LastEdit = { name: string; at: number };
	let edit = $state<LastEdit | null>(null);

	$effect(() => {
		// A save changes the date, which asks again.
		void updatedAt;
		let outdated = false;
		request<LastEdit | null>(`/api/activity/last-edit?id=${encodeURIComponent(id)}`)
			.then((found) => {
				if (!outdated) edit = found;
			})
			// It's only a hint: an editor that works shouldn't show an error for it.
			.catch(() => {});
		return () => (outdated = true);
	});
</script>

{#if edit}
	<p class="text-caption break-words text-text-muted">
		{t("dashboard.last_edited", {
			name: edit.name,
			time: timeAgo(edit.at, Date.now(), locale(), t("common.just_now"))
		})}
	</p>
{/if}
