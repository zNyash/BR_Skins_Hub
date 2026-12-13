<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { request } from "$lib/api";
	import { REPORT_LABELS, type ReportTarget } from "$lib/reports";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as Select from "@brskins/ui/primitives/select";
	import { Textarea } from "@brskins/ui/primitives/textarea";

	let { open = $bindable(), target }: { open: boolean; target: ReportTarget } = $props();

	let reason = $state("");
	let note = $state("");
	let sending = $state(false);

	async function send(event: SubmitEvent) {
		event.preventDefault();
		if (!reason || sending) return;
		sending = true;
		try {
			await request("/api/reports", {
				method: "POST",
				body: { target_type: target.type, target_id: target.id, reason, note: note || undefined }
			});
			toast.success("Report sent");
			open = false;
			reason = "";
			note = "";
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			sending = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>Report {target.name}</Dialog.Title>
			<Dialog.Description>An admin will look at it and decide what to do.</Dialog.Description>
		</Dialog.Header>

		<form id="report-form" class="flex flex-col gap-3" onsubmit={send}>
			<div class="flex flex-col gap-2">
				<span class="text-label" id="report-reason">Reason</span>
				<Select.Root type="single" bind:value={reason}>
					<Select.Trigger class="bg-layer-2" aria-labelledby="report-reason">
						{REPORT_LABELS[reason as keyof typeof REPORT_LABELS] ?? "Pick a reason"}
					</Select.Trigger>
					<Select.Content>
						{#each Object.entries(REPORT_LABELS) as [value, label] (value)}
							<Select.Item {value}>{label}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<label class="flex flex-col gap-2 text-label">
				Note (optional)
				<Textarea
					class="bg-layer-2"
					maxlength={500}
					placeholder="What's wrong, so the admin doesn't have to guess"
					bind:value={note}
				/>
			</label>
		</form>

		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">Cancel</Button>
				{/snippet}
			</Dialog.Close>
			<Button form="report-form" type="submit" disabled={!reason || sending}>
				{#if sending}<Icon name="loader-circle" class="animate-spin" />{/if}
				Send report
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
