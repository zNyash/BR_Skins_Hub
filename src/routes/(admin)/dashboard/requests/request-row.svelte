<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import { ListRow } from "@brskins/ui/list-row";
	import Avatar from "$comp/avatar.svelte";
	import { timeAgo } from "../format";
	import type { PendingRequest } from "./review";

	let { request, href, current }: { request: PendingRequest; href: string; current: boolean } =
		$props();
</script>

<ListRow {href} {current}>
	{#snippet leading()}
		<div class="h-10 w-16 shrink-0 overflow-hidden rounded-md bg-layer-3">
			<img src={request.images.gameplay_1} alt="" class="size-full object-cover" />
		</div>
	{/snippet}
	<div class="flex flex-col gap-1">
		<p class="truncate text-body-strong">{request.name}</p>
		<div class="flex min-w-0 items-center gap-2 text-caption text-text-muted">
			<Avatar osuId={request.player.osu_id} name={request.player.name} size="xs" />
			<span class="truncate">{request.player.name}</span>
		</div>
	</div>
	{#snippet trailing()}
		{timeAgo(request.created_at, Date.now(), locale(), t("common.just_now"))}
	{/snippet}
</ListRow>
