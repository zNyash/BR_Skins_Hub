<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { flip } from "svelte/animate";
	import { SORTABLE_GHOST_CLASS, moveItem, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";
	import type { ImageItem } from "../../skin-images";
	import { useGuard } from "$lib/unsaved/context.svelte";

	let { images = $bindable(), skinName }: { images: ImageItem[]; skinName: string } = $props();

	// A save uploads the list as it was when it started, so it stays as is until the save ends.
	const guard = useGuard();

	let fileInput = $state<HTMLInputElement | null>(null);
	let isFileDragOver = $state(false);

	const iconButton =
		"flex size-11 shrink-0 items-center justify-center rounded-md transition-colors duration-fast min-[900px]:size-8";

	function addFiles(files: FileList | null | undefined) {
		if (!files || guard.saving) return;
		for (const file of files) {
			if (!file.type.startsWith("image/")) continue;
			const preview = URL.createObjectURL(file);
			images.push({ id: preview, kind: "file", file, preview });
		}
	}

	function removeImage(index: number) {
		const item = images[index];
		if (item.kind === "file") URL.revokeObjectURL(item.preview);
		images.splice(index, 1);
	}

	// Dropping files from the computer anywhere on the page adds them while this editor is open.
	// Reordering uses pointer events (sortable), not HTML5 drag, so only real file drags get here.
	const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

	function handleWindowDragOver(event: DragEvent) {
		if (!hasFiles(event)) return;
		event.preventDefault();
		isFileDragOver = true;
	}
	function handleWindowDragLeave(event: DragEvent) {
		// relatedTarget is null only when the pointer leaves the window, not when it moves between elements.
		if (event.relatedTarget === null) isFileDragOver = false;
	}
	function handleWindowDrop(event: DragEvent) {
		if (!hasFiles(event)) return;
		event.preventDefault();
		isFileDragOver = false;
		addFiles(event.dataTransfer?.files);
	}
</script>

<svelte:window
	ondragenter={handleWindowDragOver}
	ondragover={handleWindowDragOver}
	ondragleave={handleWindowDragLeave}
	ondrop={handleWindowDrop}
/>

{#if isFileDragOver}
	<div class="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-surface/80 p-8">
		<div
			class="flex size-full flex-col items-center justify-center gap-3 rounded-xl text-section-title outline-2 outline-accent-color outline-dashed"
		>
			<Icon name="image-up" class="size-10 text-accent-color" />
			{skinName
				? t("dashboard.skins.drop_images", { name: skinName })
				: t("dashboard.skins.drop_images_unnamed")}
		</div>
	</div>
{/if}

<section class="flex flex-col gap-4" aria-label={t("dashboard.skins.images")}>
	<div class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 flex-col gap-1">
			<span class="text-label">{t("dashboard.skins.images_count", { count: images.length })}</span>
			<span class="text-caption text-text-muted">
				{t("dashboard.skins.images_hint")}
			</span>
		</div>
		<Button
			variant="secondary"
			class="min-[900px]:h-8"
			disabled={guard.saving}
			onclick={() => fileInput?.click()}
		>
			<Icon name="image-up" class="size-4" />
			{t("dashboard.skins.add_images")}
		</Button>
		<input
			bind:this={fileInput}
			type="file"
			multiple
			accept="image/*"
			class="hidden"
			onchange={(e) => {
				addFiles(e.currentTarget.files);
				e.currentTarget.value = ""; // allow picking the same file again
			}}
		/>
	</div>

	{#if images.length === 0}
		<p class="rounded-md bg-layer-2 p-4 text-center text-body text-text-muted">
			{t("dashboard.skins.no_images")}
		</p>
	{/if}
	<div
		class="images-grid grid gap-4"
		use:sortable={{
			onMove: (from, to) => {
				if (!guard.saving) images = moveItem(images, from, to);
			}
		}}
	>
		{#each images as item, i (item.id)}
			<div
				data-sortable-item
				animate:flip={{ duration: 150 }}
				class={cn(
					"group relative aspect-video cursor-grab touch-manipulation overflow-hidden rounded-md bg-layer-2 select-none",
					SORTABLE_GHOST_CLASS,
					item.kind === "file" && "outline-2 outline-offset-2 outline-accent-color outline-dashed"
				)}
			>
				<img
					src={item.kind === "url" ? item.url : item.preview}
					alt={t("dashboard.skins.image_alt", { n: i + 1 })}
					draggable="false"
					class="pointer-events-none size-full object-cover"
				/>
				{#if i === 0}
					<Badge class="absolute top-2 left-2 rounded-sm">{t("dashboard.skins.thumbnail")}</Badge>
				{/if}
				{#if item.kind === "file"}
					<Badge variant="image" class="absolute bottom-2 left-2"
						>{t("dashboard.not_uploaded")}</Badge
					>
				{/if}
				<button
					type="button"
					class={cn(
						iconButton,
						"absolute top-1 right-1 bg-surface/80 text-text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-text max-[899px]:opacity-100 [@media(hover:none)]:opacity-100"
					)}
					aria-label={t("dashboard.skins.remove_image", { n: i + 1 })}
					disabled={guard.saving}
					onclick={() => removeImage(i)}
				>
					<Icon name="x" class="size-4" />
				</button>
			</div>
		{/each}
	</div>
</section>

<style>
	.images-grid {
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
	}
</style>
