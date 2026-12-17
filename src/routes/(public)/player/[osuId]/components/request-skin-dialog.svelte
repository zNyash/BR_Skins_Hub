<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import { request } from "$lib/api";
	import { createImageUploader } from "$lib/uploadthing";
	import { MAX_PENDING, REQUIRED_SLOTS, SLOTS, type Slot } from "$convex/lib/skinRequests";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { canSend, fillSlot, uploadOrder, type SlotFiles } from "../request-form";

	/** The player on their own page asks for a skin the site doesn't have yet. */
	let { open = $bindable(false), pending }: { open: boolean; pending: number } = $props();

	const SLOT_LABELS: Record<Slot, TKey> = {
		gameplay_1: "profile.request.slot.gameplay_1",
		gameplay_2: "profile.request.slot.gameplay_2",
		song_select: "profile.request.slot.song_select",
		mods: "profile.request.slot.mods",
		result_top: "profile.request.slot.result_top",
		result_bottom: "profile.request.slot.result_bottom"
	};

	const upload = createImageUploader("requestImageUploader");

	let name = $state("");
	let author = $state("");
	let downloadUrl = $state("");
	// The converted files, uploaded only on Send, and their previews.
	let slots = $state.raw<SlotFiles>({});
	let previews = $state<Partial<Record<Slot, string>>>({});
	let converting = $state<Partial<Record<Slot, boolean>>>({});
	let sending = $state(false);
	let progress = $state(0);
	let dragOver = $state<Slot | null>(null);
	// Only the latest file dropped into a slot may land there.
	const runs: Partial<Record<Slot, number>> = {};

	const check = $derived(canSend({ name, download_url: downloadUrl, slots }, pending));
	const busy = $derived(sending || Object.values(converting).some(Boolean));

	function setPreview(slot: Slot, file: File | undefined) {
		if (previews[slot]) URL.revokeObjectURL(previews[slot]);
		previews[slot] = file ? URL.createObjectURL(file) : undefined;
	}

	async function put(slot: Slot, file: File | undefined) {
		if (!file || sending) return;
		const run = (runs[slot] ?? 0) + 1;
		runs[slot] = run;
		converting[slot] = true;
		try {
			const next = await fillSlot(slots, slot, file);
			if (runs[slot] !== run) return;
			// Other slots may have changed while this one converted; only this slot is taken.
			slots = { ...slots, [slot]: next[slot] };
			setPreview(slot, next[slot]);
		} catch {
			if (runs[slot] === run)
				toast.error(t("profile.request.bad_image", { slot: t(SLOT_LABELS[slot]) }));
		} finally {
			if (runs[slot] === run) converting[slot] = false;
		}
	}

	function clear(slot: Slot) {
		runs[slot] = (runs[slot] ?? 0) + 1;
		converting[slot] = false;
		const next = { ...slots };
		delete next[slot];
		slots = next;
		setPreview(slot, undefined);
	}

	function reset() {
		for (const slot of SLOTS) clear(slot);
		name = "";
		author = "";
		downloadUrl = "";
	}

	$effect(() => () => {
		for (const url of Object.values(previews)) if (url) URL.revokeObjectURL(url);
	});

	function handleDrop(event: DragEvent, slot: Slot) {
		event.preventDefault();
		dragOver = null;
		put(slot, event.dataTransfer?.files[0]);
	}

	async function send(event: SubmitEvent) {
		event.preventDefault();
		if (!check.ok || busy) return;
		sending = true;
		progress = 0;
		try {
			const order = uploadOrder(slots);
			const urls = await upload(order.files, (percent) => (progress = percent));
			if (!urls || urls.length !== order.files.length) {
				toast.error(t("profile.request.upload_failed"));
				return;
			}
			await request("/api/me/skin-requests", {
				method: "POST",
				body: {
					name: name.trim(),
					author: author.trim() || undefined,
					download_url: downloadUrl.trim(),
					images: order.images(urls)
				}
			});
			await invalidate("app:requests");
			toast.success(t("profile.request.sent"));
			open = false;
			reset();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : t("profile.request.failed"));
		} finally {
			sending = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		closeLabel={t("common.close")}
		class="flex max-h-[min(90vh,880px)] flex-col gap-4 bg-layer-1 sm:max-w-2xl"
	>
		<Dialog.Header>
			<Dialog.Title>{t("profile.request.title")}</Dialog.Title>
			<Dialog.Description>{t("profile.request.intro")}</Dialog.Description>
		</Dialog.Header>

		<form
			id="request-skin-form"
			class="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-1"
			onsubmit={send}
		>
			<div class="grid gap-4 sm:grid-cols-2">
				<div class="flex flex-col gap-2">
					<label for="request-name" class="text-label">{t("profile.request.name")}</label>
					<Input id="request-name" class="bg-layer-2" required bind:value={name} />
				</div>
				<div class="flex flex-col gap-2">
					<label for="request-author" class="text-label">
						{t("profile.request.author")}
						<span class="text-caption text-text-muted">({t("profile.request.optional")})</span>
					</label>
					<Input id="request-author" class="bg-layer-2" bind:value={author} />
				</div>
				<div class="flex flex-col gap-2 sm:col-span-2">
					<label for="request-link" class="text-label">{t("profile.request.link")}</label>
					<Input
						id="request-link"
						type="url"
						class="bg-layer-2"
						required
						aria-describedby="request-link-notice"
						aria-invalid={downloadUrl.trim() !== "" && !check.ok && check.reason === "link"}
						bind:value={downloadUrl}
					/>
					<p id="request-link-notice" class="flex items-start gap-2 text-caption text-text-muted">
						<Icon name="info" class="size-4" />
						{t("profile.request.link_notice")}
					</p>
				</div>
			</div>

			<fieldset class="flex flex-col gap-2">
				<legend class="pb-2 text-label">{t("profile.request.screenshots")}</legend>
				<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
					{#each SLOTS as slot (slot)}
						{@const label = t(SLOT_LABELS[slot])}
						{@const preview = previews[slot]}
						<div class="flex flex-col gap-1">
							<span class="text-caption">
								{label}
								{#if !REQUIRED_SLOTS.includes(slot)}
									<span class="text-text-muted">({t("profile.request.optional")})</span>
								{/if}
							</span>
							<div
								role="group"
								aria-label={label}
								class={cn(
									"relative aspect-video overflow-hidden rounded-md bg-layer-2",
									!preview && "border-2 border-dashed border-layer-3",
									dragOver === slot && "outline-2 outline-offset-2 outline-accent-color"
								)}
								ondragenter={(e) => {
									e.preventDefault();
									dragOver = slot;
								}}
								ondragover={(e) => e.preventDefault()}
								ondragleave={(e) => {
									if (!e.currentTarget.contains(e.relatedTarget as Node | null)) dragOver = null;
								}}
								ondrop={(e) => handleDrop(e, slot)}
							>
								<label
									class="flex size-full cursor-pointer flex-col items-center justify-center gap-1 p-2 text-center text-caption text-text-muted transition-colors duration-fast hover:bg-layer-3 hover:text-text has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent-color"
								>
									<input
										type="file"
										accept="image/*"
										class="sr-only"
										disabled={sending}
										aria-label={t(preview ? "profile.request.replace" : "profile.request.pick", {
											slot: label
										})}
										onchange={(e) => {
											put(slot, e.currentTarget.files?.[0]);
											e.currentTarget.value = ""; // allow picking the same file again
										}}
									/>
									{#if preview}
										<img src={preview} alt="" class="absolute inset-0 size-full object-cover" />
									{:else}
										<Icon name="image-up" class="size-5" />
										{t("profile.request.drop")}
									{/if}
								</label>
								{#if converting[slot]}
									<div class="absolute inset-0 grid place-items-center bg-surface/60">
										<Icon name="loader-circle" class="size-5 animate-spin" />
									</div>
								{/if}
								{#if preview && !sending}
									<button
										type="button"
										class="absolute top-1 right-1 flex size-8 items-center justify-center rounded-md bg-layer-2 text-text shadow-float hover:bg-layer-3"
										aria-label={t("profile.request.clear", { slot: label })}
										onclick={() => clear(slot)}
									>
										<Icon name="x" class="size-4" />
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</fieldset>
		</form>

		<Dialog.Footer class="items-center">
			<p class={cn("mr-auto text-caption text-text-muted", pending >= MAX_PENDING && "text-error")}>
				{pending >= MAX_PENDING
					? t("profile.request.limit_reached")
					: t("profile.request.limit_note")}
			</p>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button form="request-skin-form" type="submit" disabled={!check.ok || busy}>
				{#if sending}
					<Icon name="loader-circle" class="animate-spin" />
					{t("profile.request.sending")}
					<span class="tabular-nums">{progress}%</span>
				{:else}
					{t("profile.request.send")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
