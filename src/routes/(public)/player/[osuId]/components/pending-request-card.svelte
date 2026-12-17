<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { t } from "$lib/i18n/t.svelte";
	import { request } from "$lib/api";
	import type { Doc } from "$convex/_generated/dataModel";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";

	/** One of the player's own skin requests waiting for review. Only they ever see it. */
	let { skinRequest }: { skinRequest: Doc<"skinRequests"> } = $props();

	let cancelling = $state(false);

	async function cancel() {
		const confirmed = await askConfirm({
			title: t("profile.request.cancel_title"),
			description: t("profile.request.cancel_text", { name: skinRequest.name }),
			confirmLabel: t("profile.request.cancel"),
			cancelLabel: t("profile.request.keep"),
			destructive: true
		});
		if (!confirmed) return;
		cancelling = true;
		try {
			await request(`/api/me/skin-requests/${skinRequest._id}`, { method: "DELETE" });
			await invalidate("app:requests");
			toast.success(t("profile.request.cancelled"));
		} catch (err) {
			toast.error(err instanceof Error ? err.message : t("profile.request.cancel_failed"));
		} finally {
			cancelling = false;
		}
	}
</script>

<article class="flex flex-col overflow-clip rounded-lg bg-layer-1">
	<div class="relative">
		<img
			src={skinRequest.images.gameplay_1}
			alt=""
			class="aspect-video w-full bg-layer-3 object-cover opacity-60"
		/>
		<Badge variant="image" class="pointer-events-none absolute top-2 left-2">
			<Icon name="clock" />
			{t("profile.request.pending")}
		</Badge>
	</div>
	<div class="flex items-center gap-2 p-2">
		<div class="flex min-w-0 flex-1 flex-col">
			<span class="truncate">{skinRequest.name}</span>
			{#if skinRequest.author}
				<span class="truncate text-caption text-text-muted">{skinRequest.author}</span>
			{/if}
		</div>
		<Button
			variant="ghost"
			class="shrink-0 text-text-muted hover:text-error min-[900px]:h-8"
			disabled={cancelling}
			onclick={cancel}
		>
			{#if cancelling}<Icon name="loader-circle" class="animate-spin" />{/if}
			{t("profile.request.cancel")}
		</Button>
	</div>
</article>
