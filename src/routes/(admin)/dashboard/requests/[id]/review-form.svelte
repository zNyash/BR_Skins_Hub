<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { flip } from "svelte/animate";
	import { MAX_REASON, SLOTS, type Slot } from "$convex/lib/skinRequests";
	import { intlLocale } from "$lib/i18n/core";
	import { request as send } from "$lib/api";
	import { uploadOsk, type OskStatus } from "$lib/osk/drive-upload";
	import { readOsk } from "$lib/osk/osk";
	import { isHttpUrl } from "$lib/links";
	import { normalizeTags } from "$lib/tags";
	import { hashImage } from "$lib/thumbhash";
	import type { SkinWithPlayers } from "$lib/types";
	import Avatar from "$comp/avatar.svelte";
	import ImageViewer from "$comp/skin/image-viewer.svelte";
	import { SORTABLE_GHOST_CLASS, moveItem, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import EditorFrame from "../../components/editor-frame.svelte";
	import OskDropzone from "../../components/osk-dropzone.svelte";
	import TagInput from "../../dialogs/tag-input.svelte";
	import {
		declineReasonFor,
		duplicateOf,
		fieldChoice,
		type FieldChoice,
		type PendingRequest
	} from "../review";

	let {
		request,
		skins,
		done
	}: {
		request: PendingRequest;
		skins: SkinWithPlayers[];
		done: (handledId: string, skinsChanged: boolean) => Promise<void>;
	} = $props();

	const field = "h-11 bg-layer-2 min-[900px]:h-9";

	// The form starts from this request; the page remounts it ({#key}) for another one.
	// svelte-ignore state_referenced_locally
	const initial = request;

	let name = $state(initial.name);
	let author = $state(initial.author ?? "");
	let nameChoice = $state<FieldChoice>(fieldChoice(initial.name, null));
	let authorChoice = $state<FieldChoice>(fieldChoice(initial.author, null));
	let oskName = $state<string | null>(null);
	let tags = $state<string[]>([]);

	let osk = $state<File | null>(null);
	let optimize = $state(true);
	let oskStatus = $state<OskStatus | null>(null);

	// Every slot the player filled, in slot order; the reviewer drags to reorder and un-keeps.
	let order = $state<Slot[]>(SLOTS.filter((slot) => initial.images[slot]));
	let kept = $state<Record<string, boolean>>(Object.fromEntries(SLOTS.map((s) => [s, true])));

	// The screenshots fullscreen, in the current order, the switched-off ones included.
	let viewerOpen = $state(false);
	let viewerIndex = $state(0);
	let viewerOpener = $state<HTMLElement | null>(null);

	let busy = $state<"approve" | "decline" | null>(null);
	let declineOpen = $state(false);
	let reason = $state("");

	const duplicate = $derived(duplicateOf([request.name, oskName], skins));
	const tagSuggestions = $derived([...new Set(skins.flatMap((s) => s.tags ?? []))].sort());
	const canApprove = $derived(osk !== null && name.trim().length > 0 && busy === null);
	const sentDate = $derived(
		new Date(request.created_at).toLocaleDateString(intlLocale(locale()), { dateStyle: "long" })
	);

	async function fillFromOsk(file: File) {
		try {
			const info = await readOsk(file);
			oskName = info.name;
			nameChoice = fieldChoice(request.name, info.name);
			authorChoice = fieldChoice(request.author, info.author);
			name = nameChoice.kind === "same" ? nameChoice.value : nameChoice.file;
			author = authorChoice.kind === "same" ? authorChoice.value : authorChoice.file;
		} catch {
			osk = null;
			toast.error(t("dashboard.osk.invalid"));
		}
	}

	// A hash that can't be made (CORS, decode error) is fine: the image shows without a placeholder.
	async function hashUrl(url: string): Promise<string> {
		try {
			const response = await fetch(url);
			return (await hashImage(await response.blob())) ?? "";
		} catch {
			return "";
		}
	}

	// A failure (most often the request was handled or cancelled meanwhile) reloads the list, which
	// shows "not waiting anymore" when the request is gone.
	async function failed(e: unknown) {
		toast.error((e as Error).message);
		await invalidate("app:requests");
	}

	async function approve() {
		if (!osk || !canApprove) return;
		busy = "approve";
		try {
			const skinName = name.trim();
			const download_url = await uploadOsk(osk, skinName, {
				optimize,
				onStatus: (status) => (oskStatus = status),
				requestId: request._id
			});
			const preview_images = order
				.filter((slot) => kept[slot])
				.map((slot) => request.images[slot]!);
			const preview_hashes = await Promise.all(preview_images.map(hashUrl));
			await send(`/api/skin-requests/${request._id}/approve`, {
				method: "POST",
				body: {
					name: skinName,
					author: author.trim() || undefined,
					download_url,
					preview_images,
					preview_hashes,
					tags: normalizeTags(tags)
				}
			});
			toast.success(t("dashboard.requests.approved", { name: skinName }));
			await done(request._id, true);
		} catch (e) {
			await failed(e);
		} finally {
			busy = null;
			oskStatus = null;
		}
	}

	function openDecline() {
		reason = declineReasonFor(duplicate, t);
		declineOpen = true;
	}

	async function decline() {
		if (busy) return;
		busy = "decline";
		try {
			await send(`/api/skin-requests/${request._id}/decline`, {
				method: "POST",
				body: { reason: reason.trim() || undefined }
			});
			declineOpen = false;
			toast.success(t("dashboard.requests.declined", { name: request.name }));
			await done(request._id, false);
		} catch (e) {
			declineOpen = false;
			await failed(e);
		} finally {
			busy = null;
		}
	}
</script>

{#snippet choices(choice: FieldChoice, value: string, pick: (next: string) => void)}
	{#if choice.kind === "choose"}
		<div class="flex flex-wrap gap-2">
			{#each [{ label: t( "dashboard.requests.from_file", { value: choice.file } ), value: choice.file }, { label: t( "dashboard.requests.from_player", { value: choice.player } ), value: choice.player }] as option (option.label)}
				<Button
					type="button"
					variant="secondary"
					size="sm"
					aria-pressed={value.trim() === option.value}
					class="h-11 max-w-full bg-layer-2 hover:bg-layer-3 aria-pressed:bg-accent-color aria-pressed:text-on-accent min-[900px]:h-8"
					onclick={() => pick(option.value)}
				>
					<span class="truncate">{option.label}</span>
				</Button>
			{/each}
		</div>
	{/if}
{/snippet}

<EditorFrame
	title={request.name}
	subtitle={t("dashboard.requests.sent", { name: request.player.name, date: sentDate })}
	menu={[{ label: t("dashboard.requests.decline"), onSelect: openDecline, destructive: true }]}
>
	{#snippet avatar()}
		<Avatar osuId={request.player.osu_id} name={request.player.name} size="sm" />
	{/snippet}
	{#snippet actions()}
		<a
			href={resolve("/(public)/player/[osuId]", { osuId: String(request.player.osu_id) })}
			target="_blank"
			rel="noopener noreferrer"
			class="shrink-0 text-accent-color hover:underline"
		>
			{t("dashboard.requests.view_profile")}
		</a>
	{/snippet}

	<div class="flex flex-col gap-6">
		{#if duplicate}
			<div class="flex gap-3 rounded-md bg-layer-2 p-4" role="status">
				<Icon name="triangle-alert" class="size-5 shrink-0 text-warning" />
				<div class="flex min-w-0 flex-col gap-1">
					<p class="text-body-strong">{t("dashboard.requests.duplicate")}</p>
					<p class="text-caption text-text-muted">
						{#each t( "dashboard.requests.duplicate_text", { name: "\u0000" } ).split("\u0000") as part, i (i)}
							{#if i > 0}
								<a
									href={resolve("/(public)/skins/[skinId]", { skinId: duplicate._id })}
									target="_blank"
									rel="noopener noreferrer"
									class="text-accent-color hover:underline">{duplicate.name}</a
								>
							{/if}{part}
						{/each}
					</p>
				</div>
			</div>
		{/if}

		<div class="flex flex-col gap-2">
			{#if isHttpUrl(request.download_url)}
				<Button
					href={request.download_url}
					target="_blank"
					rel="noopener noreferrer"
					variant="secondary"
					class="self-start bg-layer-2 hover:bg-layer-3"
				>
					<Icon name="external-link" />
					{t("dashboard.requests.download")}
				</Button>
			{/if}
			<OskDropzone bind:file={osk} bind:optimize status={oskStatus} onpick={fillFromOsk} />
			{#if !osk}
				<p class="text-caption text-text-muted">{t("dashboard.requests.osk_required")}</p>
			{/if}
		</div>

		<div class="form-grid">
			<div class="flex flex-col gap-2">
				<label for="request-name" class="text-label">{t("dashboard.name")}</label>
				{@render choices(nameChoice, name, (next) => (name = next))}
				<Input id="request-name" class={field} autocomplete="off" bind:value={name} />
			</div>
			<div class="flex flex-col gap-2">
				<label for="request-author" class="text-label">{t("dashboard.author")}</label>
				{@render choices(authorChoice, author, (next) => (author = next))}
				<Input id="request-author" class={field} autocomplete="off" bind:value={author} />
			</div>
			<div class="full">
				<TagInput id="request-tags" bind:tags suggestions={tagSuggestions} />
			</div>
		</div>

		<section class="flex flex-col gap-4" aria-label={t("dashboard.requests.screenshots")}>
			<div class="flex flex-col gap-1">
				<span class="text-label">{t("dashboard.requests.screenshots")}</span>
				<span class="text-caption text-text-muted">{t("dashboard.requests.screenshots_hint")}</span>
			</div>
			<div
				class="shots-grid grid gap-4"
				use:sortable={{ onMove: (from, to) => (order = moveItem(order, from, to)) }}
			>
				{#each order as slot (slot)}
					{@const slotLabel = t(`profile.request.slot.${slot}`)}
					<div
						data-sortable-item
						animate:flip={{ duration: 150 }}
						class={cn(
							"flex cursor-grab touch-manipulation flex-col gap-2 rounded-md bg-layer-2 p-2 select-none",
							SORTABLE_GHOST_CLASS
						)}
					>
						<!-- A handle drags like the rest of the tile; a click without moving opens the viewer. -->
						<button
							type="button"
							data-sortable-handle
							aria-label={t("dashboard.requests.view_screenshot", { slot: slotLabel })}
							class="cursor-grab rounded-sm focus-visible:outline-2 focus-visible:outline-accent-color"
							onclick={(event) => {
								viewerIndex = order.indexOf(slot);
								viewerOpener = event.currentTarget;
								viewerOpen = true;
							}}
						>
							<img
								src={request.images[slot]}
								alt={slotLabel}
								draggable="false"
								class={cn(
									"pointer-events-none aspect-video w-full rounded-sm object-cover transition-opacity duration-fast",
									!kept[slot] && "opacity-40"
								)}
							/>
						</button>
						<div class="flex items-center justify-between gap-2">
							<span class="truncate text-caption">{slotLabel}</span>
							<label class="flex shrink-0 items-center gap-2 text-caption text-text-muted">
								{t("dashboard.requests.keep")}
								<Switch
									bind:checked={kept[slot]}
									aria-label={t("dashboard.requests.keep_slot", { slot: slotLabel })}
								/>
							</label>
						</div>
					</div>
				{/each}
			</div>
			<ImageViewer
				bind:open={viewerOpen}
				bind:index={viewerIndex}
				skin={{ name: request.name, preview_images: order.map((slot) => request.images[slot]!) }}
				opener={viewerOpener}
			/>
		</section>

		<div class="flex flex-wrap justify-end gap-2">
			<Button
				type="button"
				variant="ghost"
				class="text-error hover:bg-layer-3 hover:text-error"
				disabled={busy !== null}
				onclick={openDecline}
			>
				<Icon name="x" />
				{t("dashboard.requests.decline")}
			</Button>
			<Button type="button" disabled={!canApprove} onclick={approve}>
				{#if busy === "approve"}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.requests.approving")}
				{:else}
					<Icon name="check" />
					{t("dashboard.requests.approve")}
				{/if}
			</Button>
		</div>
	</div>
</EditorFrame>

<Dialog.Root bind:open={declineOpen}>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{t("dashboard.requests.decline_title", { name: request.name })}</Dialog.Title>
			<Dialog.Description>{t("dashboard.requests.decline_text")}</Dialog.Description>
		</Dialog.Header>
		<div class="flex flex-col gap-2">
			<label for="decline-reason" class="text-label">
				{t("dashboard.requests.reason")}
				<span class="text-caption text-text-muted">{t("dashboard.new_skin.optional")}</span>
			</label>
			<Textarea
				id="decline-reason"
				class="min-h-24 bg-layer-2"
				maxlength={MAX_REASON}
				bind:value={reason}
			/>
			<p class="self-end text-caption text-text-muted tabular-nums">
				{reason.length}/{MAX_REASON}
			</p>
		</div>
		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button type="button" variant="destructive" disabled={busy !== null} onclick={decline}>
				{#if busy === "decline"}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.requests.declining")}
				{:else}
					{t("dashboard.requests.decline")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	.form-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.full {
		grid-column: 1 / -1;
	}

	.shots-grid {
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
	}

	/* Measured on the editor's content box (its column is the nearest size container). */
	@container (max-width: 560px) {
		.form-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
