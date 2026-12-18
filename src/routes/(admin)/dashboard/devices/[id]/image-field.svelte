<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";
	import { Slider } from "@brskins/ui/primitives/slider";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { toast } from "svelte-sonner";
	import type { ImageItem } from "../../skin-images";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import {
		CleanError,
		cleanImageFile,
		DEFAULT_EDGE,
		DEFAULT_PAD,
		DEFAULT_TOL,
		type CleanOptions
	} from "./remove-background";

	// `pageDrop`: a file dropped anywhere on the page lands here. Only one field per page may take it.
	let {
		image = $bindable(),
		processing = $bindable(false),
		deviceName,
		label,
		empty,
		pageDrop = true
	}: {
		image: ImageItem | null;
		processing?: boolean;
		deviceName: string;
		label?: string;
		/** Shown while there's no image. */
		empty?: string;
		pageDrop?: boolean;
	} = $props();

	const guard = useGuard();

	type Picked = { file: File; preview: string };

	let fileInput = $state<HTMLInputElement | null>(null);
	let isFileDragOver = $state(false);

	// The picked file and its cleaned version; the draft holds whichever the switch says.
	let original = $state.raw<Picked | null>(null);
	let cleaned = $state.raw<(Picked & { settings: string }) | null>(null);
	let removeBg = $state(true);
	let tol = $state(DEFAULT_TOL);
	let pad = $state(DEFAULT_PAD);
	let edge = $state(DEFAULT_EDGE);
	let keepLargest = $state(true);
	const settings = (): CleanOptions => ({ tol, pad, edge, keepLargest });
	// Only the latest cleanup may land: a newer file or setting makes older results stale.
	let run = 0;
	let debounce: ReturnType<typeof setTimeout> | undefined;

	const asItem = ({ file, preview }: Picked): ImageItem => ({
		id: preview,
		kind: "file",
		file,
		preview
	});

	function forget() {
		run++;
		clearTimeout(debounce);
		processing = false;
		if (original) URL.revokeObjectURL(original.preview);
		if (cleaned) URL.revokeObjectURL(cleaned.preview);
		original = null;
		cleaned = null;
	}

	function setFile(files: FileList | null | undefined) {
		if (guard.saving) return;
		const file = [...(files ?? [])].find((f) => f.type.startsWith("image/"));
		if (!file) return;
		forget();
		if (image?.kind === "file") URL.revokeObjectURL(image.preview);
		original = { file, preview: URL.createObjectURL(file) };
		removeBg = true;
		tol = DEFAULT_TOL;
		pad = DEFAULT_PAD;
		edge = DEFAULT_EDGE;
		keepLargest = true;
		image = asItem(original);
		clean();
	}

	function remove() {
		if (image?.kind === "file") URL.revokeObjectURL(image.preview);
		forget();
		image = null;
	}

	async function clean() {
		clearTimeout(debounce);
		if (!original) return;
		const mine = ++run;
		const source = original;
		const options = settings();
		processing = true;
		try {
			const file = await cleanImageFile(source.file, options);
			if (mine !== run) return;
			if (cleaned) URL.revokeObjectURL(cleaned.preview);
			cleaned = { file, preview: URL.createObjectURL(file), settings: JSON.stringify(options) };
			image = asItem(cleaned);
		} catch (e) {
			if (mine !== run) return;
			const error = e instanceof CleanError ? t(e.key) : (e as Error).message;
			toast.error(t("dashboard.devices.kept_original", { error }));
			removeBg = false;
			image = asItem(source);
		} finally {
			if (mine === run) processing = false;
		}
	}

	function setRemoveBg(on: boolean) {
		if (!original) return;
		if (!on) {
			run++;
			clearTimeout(debounce);
			processing = false;
			image = asItem(original);
		} else if (cleaned?.settings === JSON.stringify(settings())) {
			image = asItem(cleaned);
		} else {
			clean();
		}
	}

	function scheduleClean() {
		clearTimeout(debounce);
		debounce = setTimeout(clean, 150);
	}

	// Reset, Remove or a finished upload replaced the image: the picked files are no longer ours.
	$effect(() => {
		if (!original) return;
		const id = image?.id;
		if (id !== original.preview && id !== cleaned?.preview) forget();
	});

	// On unmount, free what the draft doesn't hold (the draft frees its own).
	$effect(() => () => {
		clearTimeout(debounce);
		run++;
		for (const picked of [original, cleaned]) {
			if (picked && picked.preview !== image?.id) URL.revokeObjectURL(picked.preview);
		}
	});

	// Dropping a file anywhere on the page sets it while this editor is open.
	const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

	function handleWindowDragOver(event: DragEvent) {
		if (!pageDrop || !hasFiles(event)) return;
		event.preventDefault();
		isFileDragOver = true;
	}
	function handleWindowDragLeave(event: DragEvent) {
		if (event.relatedTarget === null) isFileDragOver = false;
	}
	function handleWindowDrop(event: DragEvent) {
		if (!pageDrop || !hasFiles(event)) return;
		event.preventDefault();
		isFileDragOver = false;
		setFile(event.dataTransfer?.files);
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
			{deviceName
				? t("dashboard.devices.drop_image", { name: deviceName })
				: t("dashboard.devices.drop_image_unnamed")}
		</div>
	</div>
{/if}

<section class="flex flex-col gap-4" aria-label={label ?? t("dashboard.devices.image")}>
	<div class="flex items-center justify-between gap-3">
		<div class="flex min-w-0 flex-col gap-1">
			<span class="text-label">{label ?? t("dashboard.devices.image")}</span>
			{#if pageDrop}
				<span class="text-caption text-text-muted">{t("dashboard.devices.image_hint")}</span>
			{/if}
		</div>
		<div class="flex items-center gap-2">
			{#if image}
				<Button
					variant="ghost"
					class="text-error hover:text-error min-[900px]:h-8"
					disabled={guard.saving}
					onclick={remove}
				>
					<Icon name="trash" class="size-4" />
					{t("dashboard.remove")}
				</Button>
			{/if}
			<Button
				variant="secondary"
				class="min-[900px]:h-8"
				disabled={guard.saving}
				onclick={() => fileInput?.click()}
			>
				<Icon name="image-up" class="size-4" />
				{image ? t("dashboard.devices.replace_image") : t("dashboard.devices.add_image")}
			</Button>
		</div>
		<input
			bind:this={fileInput}
			type="file"
			accept="image/*"
			class="hidden"
			onchange={(e) => {
				setFile(e.currentTarget.files);
				e.currentTarget.value = ""; // allow picking the same file again
			}}
		/>
	</div>

	{#if original}
		<div class="flex flex-col gap-3">
			<label class="flex items-center gap-3">
				<Switch
					bind:checked={removeBg}
					onCheckedChange={setRemoveBg}
					disabled={guard.saving}
					size="sm"
				/>
				<span class="flex flex-col">
					<span class="text-body">{t("dashboard.devices.remove_bg")}</span>
					<span class="text-caption text-text-muted">
						{t("dashboard.devices.remove_bg_hint")}
					</span>
				</span>
			</label>
			<details class="group flex flex-col gap-3">
				<summary
					class="flex w-fit cursor-pointer list-none items-center gap-1 text-caption text-text-muted hover:text-text"
				>
					<Icon name="chevron-right" class="size-4 transition-transform group-open:rotate-90" />
					{t("dashboard.devices.adjust")}
				</summary>
				<div class="flex max-w-80 flex-col gap-4 pt-3">
					<div class="flex flex-col gap-2">
						<div class="flex justify-between text-caption">
							<span>{t("dashboard.devices.tolerance")}</span>
							<span class="text-text-muted tabular-nums">{tol}</span>
						</div>
						<Slider
							type="single"
							bind:value={tol}
							thumbLabel={t("dashboard.devices.tolerance")}
							min={0}
							max={200}
							step={1}
							disabled={!removeBg || guard.saving}
							onValueChange={scheduleClean}
						/>
						<span class="text-caption text-text-muted">
							{t("dashboard.devices.tolerance_hint")}
						</span>
					</div>
					<div class="flex flex-col gap-2">
						<div class="flex justify-between text-caption">
							<span>{t("dashboard.devices.margin")}</span>
							<span class="text-text-muted tabular-nums">{pad}px</span>
						</div>
						<Slider
							type="single"
							bind:value={pad}
							thumbLabel={t("dashboard.devices.margin")}
							min={0}
							max={100}
							step={1}
							disabled={!removeBg || guard.saving}
							onValueChange={scheduleClean}
						/>
					</div>
					<div class="flex flex-col gap-2">
						<div class="flex justify-between text-caption">
							<span>{t("dashboard.devices.edge")}</span>
							<span class="text-text-muted tabular-nums">{edge}px</span>
						</div>
						<Slider
							type="single"
							bind:value={edge}
							thumbLabel={t("dashboard.devices.edge")}
							min={0}
							max={6}
							step={1}
							disabled={!removeBg || guard.saving}
							onValueChange={scheduleClean}
						/>
					</div>
					<label class="flex items-center gap-3">
						<Switch
							bind:checked={keepLargest}
							onCheckedChange={() => clean()}
							disabled={!removeBg || guard.saving}
							size="sm"
						/>
						<span class="flex flex-col">
							<span class="text-caption">{t("dashboard.devices.remove_shadow")}</span>
							<span class="text-caption text-text-muted">
								{t("dashboard.devices.remove_shadow_hint")}
							</span>
						</span>
					</label>
				</div>
			</details>
		</div>
	{/if}

	{#if image}
		<div
			class="relative aspect-video max-w-80 overflow-hidden rounded-md {image.kind === 'file'
				? 'outline-2 outline-offset-2 outline-accent-color outline-dashed'
				: 'bg-layer-2'}"
			style={image.kind === "file"
				? "background: repeating-conic-gradient(var(--color-layer-3) 0 25%, var(--color-layer-2) 0 50%) 0 0 / 16px 16px"
				: undefined}
		>
			<img
				src={image.kind === "url" ? image.url : image.preview}
				alt={deviceName}
				class="size-full object-contain transition-opacity duration-fast {processing
					? 'opacity-40'
					: ''}"
			/>
			{#if processing}
				<div
					class="absolute inset-0 flex items-center justify-center gap-2 text-caption"
					aria-live="polite"
				>
					<Icon name="loader-circle" class="size-4 animate-spin" />
					{t("dashboard.devices.removing_bg")}
				</div>
			{/if}
			{#if image.kind === "file"}
				<Badge variant="image" class="absolute bottom-2 left-2">{t("dashboard.not_uploaded")}</Badge
				>
			{/if}
		</div>
	{:else}
		<p class="rounded-md bg-layer-2 p-4 text-center text-body text-text-muted">
			{empty ?? t("dashboard.devices.no_image")}
		</p>
	{/if}
</section>
