<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { request } from "$lib/api";
	import { reasonsFor } from "$convex/lib/reports";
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
			toast.success(t("errors.report_form.sent"));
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
			<Dialog.Title>{t("errors.report_form.title", { name: target.name })}</Dialog.Title>
			<Dialog.Description>{t("errors.report_form.description")}</Dialog.Description>
		</Dialog.Header>

		<form id="report-form" class="flex flex-col gap-3" onsubmit={send}>
			<div class="flex flex-col gap-2">
				<span class="text-label" id="report-reason">{t("errors.report_form.reason")}</span>
				<Select.Root type="single" bind:value={reason}>
					<Select.Trigger class="bg-layer-2" aria-labelledby="report-reason">
						{t(
							REPORT_LABELS[reason as keyof typeof REPORT_LABELS] ??
								"errors.report_form.pick_reason"
						)}
					</Select.Trigger>
					<Select.Content>
						{#each reasonsFor(target.type) as value (value)}
							<Select.Item {value}>{t(REPORT_LABELS[value])}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<label class="flex flex-col gap-2 text-label">
				{t("errors.report_form.note")}
				<Textarea
					class="bg-layer-2"
					maxlength={500}
					placeholder={t("errors.report_form.note_placeholder")}
					bind:value={note}
				/>
			</label>
		</form>

		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button form="report-form" type="submit" disabled={!reason || sending}>
				{#if sending}<Icon name="loader-circle" class="animate-spin" />{/if}
				{t("errors.report_form.send")}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
