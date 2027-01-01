<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import type { Id } from "$convex/_generated/dataModel";
	import { request } from "$lib/api";
	import { uploadOsk, type OskStatus } from "$lib/osk/drive-upload";
	import { readOsk } from "$lib/osk/osk";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import OskDropzone from "../components/osk-dropzone.svelte";
	import DialogCancel from "$comp/dialog-cancel.svelte";

	type Props = {
		open: boolean;
		onCreated: (skinId: Id<"skins">) => void;
	};

	let { open = $bindable(), onCreated }: Props = $props();

	const emptyForm = { name: "", author: "", download_url: "" };
	let form = $state({ ...emptyForm });
	let isCreating = $state(false);
	let osk = $state<File | null>(null);
	let optimize = $state(true);
	let oskStatus = $state<OskStatus | null>(null);
	// The last .osk uploaded, so trying again after a failed create doesn't upload it twice.
	let uploaded: { file: File; name: string; optimize: boolean; url: string } | null = null;

	const nameValid = $derived(form.name.trim().length > 0);
	const urlValid = $derived(URL.canParse(form.download_url.trim()));

	async function fillFromOsk(file: File) {
		try {
			const info = await readOsk(file);
			form.name = info.name;
			form.author = info.author ?? "";
		} catch {
			osk = null;
			toast.error(t("dashboard.osk.invalid"));
		}
	}

	async function uploadOnce(file: File) {
		const name = form.name.trim();
		const unchanged =
			uploaded?.file === file && uploaded.name === name && uploaded.optimize === optimize;
		if (uploaded && unchanged) return uploaded.url;

		const sent = { file, name, optimize };
		const url = await uploadOsk(file, name, {
			optimize,
			onStatus: (status) => (oskStatus = status)
		});
		uploaded = { ...sent, url };
		return url;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!nameValid || (!osk && !urlValid) || isCreating) return;

		isCreating = true;

		try {
			const download_url = osk ? await uploadOnce(osk) : form.download_url.trim();
			const { id } = await request<{ id: Id<"skins"> }>("/api/skins", {
				method: "POST",
				body: {
					name: form.name.trim(),
					author: form.author.trim() || undefined,
					sources: [{ url: download_url }],
					preview_images: []
				}
			});
			toast.success(t("dashboard.new_skin.created"));

			// Reload the skin list first, so the editor can find the new skin.
			await invalidate("app:skins");

			open = false;
			onCreated(id);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			isCreating = false;
			oskStatus = null;
		}
	}

	// Each opening starts fresh, whether from a trigger or from a bound `open`.
	$effect.pre(() => {
		if (open)
			untrack(() => {
				form = { ...emptyForm };
				osk = null;
				optimize = true;
				oskStatus = null;
				uploaded = null;
			});
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{t("dashboard.new_skin.title")}</Dialog.Title>
			<Dialog.Description>
				{t("dashboard.new_skin.text")}
			</Dialog.Description>
		</Dialog.Header>

		<form id="skin-creator-form" class="flex flex-col gap-3" onsubmit={handleSubmit}>
			<OskDropzone bind:file={osk} bind:optimize status={oskStatus} onpick={fillFromOsk} />

			<div class="grid grid-cols-2 gap-3">
				<div class="flex flex-col gap-2">
					<label for="create_skin_name" class="text-label">{t("dashboard.name")}</label>
					<Input
						id="create_skin_name"
						class="bg-layer-2"
						autocomplete="off"
						bind:value={form.name}
					/>
				</div>
				<div class="flex flex-col gap-2">
					<label for="create_skin_author" class="text-label">
						{t("dashboard.author")}
						<span class="text-caption text-text-muted">{t("dashboard.new_skin.optional")}</span>
					</label>
					<Input
						id="create_skin_author"
						class="bg-layer-2"
						autocomplete="off"
						bind:value={form.author}
					/>
				</div>
			</div>

			{#if osk}
				<p class="text-caption text-text-muted">{t("dashboard.new_skin.uploads_on_create")}</p>
			{:else}
				<div class="flex flex-col gap-2">
					<label for="create_skin_url" class="text-label">{t("dashboard.new_skin.url")}</label>
					<Input
						id="create_skin_url"
						class="bg-layer-2"
						placeholder="https://..."
						autocomplete="off"
						bind:value={form.download_url}
					/>
					{#if form.download_url && !urlValid}
						<p class="text-caption text-text-muted">{t("dashboard.new_skin.invalid_url")}</p>
					{/if}
				</div>
			{/if}
		</form>

		<Dialog.Footer>
			<DialogCancel />
			<Button
				form="skin-creator-form"
				type="submit"
				disabled={!nameValid || (!osk && !urlValid) || isCreating}
			>
				{#if isCreating}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.creating")}
				{:else}
					<Icon name="plus" />
					{t("dashboard.create")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
