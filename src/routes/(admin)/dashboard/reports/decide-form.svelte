<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Popover from "@brskins/ui/primitives/popover";
	import { Textarea } from "@brskins/ui/primitives/textarea";

	// Resolve or Dismiss: a popover with an optional note, which the reporter gets in their inbox.
	let { id, status }: { id: string; status: "resolved" | "dismissed" } = $props();

	let open = $state(false);
	let note = $state("");
	let sending = $state(false);
	const resolving = $derived(status === "resolved");

	async function send(event: SubmitEvent) {
		event.preventDefault();
		if (sending) return;
		sending = true;
		try {
			await request(`/api/reports/${id}`, {
				method: "PATCH",
				body: { status, note: note.trim() || undefined }
			});
			await invalidate("app:reports");
			toast.success(
				t(resolving ? "dashboard.reports.resolved_toast" : "dashboard.reports.dismissed_toast")
			);
			open = false;
			note = "";
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			sending = false;
		}
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				size="sm"
				variant={resolving ? "default" : "ghost"}
				class={resolving ? undefined : "hover:bg-layer-3"}
			>
				{t(resolving ? "dashboard.reports.resolve" : "dashboard.reports.dismiss")}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="start" class="w-80">
		<form class="flex flex-col gap-3" onsubmit={send}>
			<label class="flex flex-col gap-2 text-label">
				{t("dashboard.reports.note_label")}
				<Textarea
					class="bg-layer-2"
					maxlength={500}
					placeholder={t("dashboard.reports.note_placeholder")}
					bind:value={note}
				/>
			</label>
			<Button type="submit" size="sm" class="self-end" disabled={sending}>
				{#if sending}<Icon name="loader-circle" class="animate-spin" />{/if}
				{t(resolving ? "dashboard.reports.confirm_resolve" : "dashboard.reports.confirm_dismiss")}
			</Button>
		</form>
	</Popover.Content>
</Popover.Root>
