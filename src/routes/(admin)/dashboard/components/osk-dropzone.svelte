<script lang="ts">
	import { toast } from "svelte-sonner";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { intlLocale } from "$lib/i18n/core";
	import { MAX_OSK_BYTES } from "$lib/osk/osk";
	import { cn } from "@brskins/ui/utils";
	import type { OskStatus } from "$lib/osk/drive-upload";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Progress } from "@brskins/ui/primitives/progress";
	import { Switch } from "@brskins/ui/primitives/switch";

	let {
		file = $bindable(),
		optimize = $bindable(true),
		status = null,
		label: labelProp,
		onpick
	}: {
		file: File | null;
		optimize?: boolean;
		status?: OskStatus | null;
		label?: string;
		onpick?: (file: File) => void;
	} = $props();

	// The default reads here, not in $props(), so it follows a language switch.
	const label = $derived(labelProp ?? t("dashboard.osk.drop"));

	let dragging = $state(false);

	async function pick(next: File | undefined) {
		if (!next) return;
		if (!/\.osk$/i.test(next.name)) {
			toast.error(t("dashboard.osk.not_osk"));
			return;
		}
		if (next.size > MAX_OSK_BYTES) {
			toast.error(t("dashboard.osk.too_big"));
			return;
		}
		// A picked File only points at the file on disk, and the browser reads it again on
		// upload. If it was moved or deleted meanwhile (osu! deletes an .osk once it imports
		// it), that read fails, so keep our own copy in memory from the start.
		let copy: File;
		try {
			copy = new File([await next.arrayBuffer()], next.name, {
				type: next.type,
				lastModified: next.lastModified
			});
		} catch {
			toast.error(t("dashboard.osk.unreadable"));
			return;
		}
		file = copy;
		onpick?.(copy);
	}

	const megabytes = (bytes: number) =>
		t("dashboard.osk.megabytes", {
			size: new Intl.NumberFormat(intlLocale(locale()), {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1
			}).format(bytes / 1024 / 1024)
		});
</script>

{#if file}
	<div class="flex flex-col gap-3 rounded-lg bg-layer-2 p-3">
		<div class="flex items-center gap-3">
			<Icon name="file-archive" class="size-5 shrink-0 text-accent-color" />
			<div class="flex min-w-0 flex-1 flex-col">
				<span class="truncate text-body-strong">{file.name}</span>
				<span class="text-caption text-text-muted">{megabytes(file.size)}</span>
			</div>
			<Button
				variant="ghost"
				size="icon"
				aria-label={t("dashboard.osk.remove")}
				disabled={status !== null}
				onclick={() => (file = null)}
			>
				<Icon name="x" />
			</Button>
		</div>

		{#if status}
			<div class="flex flex-col gap-2" aria-live="polite">
				<div class="flex justify-between gap-3 text-caption">
					<span class="truncate">{t(status.label, status.params)}…</span>
					{#if status.percent !== null}
						<span class="text-text-muted tabular-nums">{status.percent}%</span>
					{/if}
				</div>
				{#if status.percent === null}
					<Progress value={100} class="animate-pulse opacity-50" />
				{:else}
					<Progress value={status.percent} />
				{/if}
			</div>
		{:else}
			<label class="flex items-center gap-3">
				<Switch bind:checked={optimize} size="sm" />
				<span class="flex flex-col">
					<span class="text-body">{t("dashboard.osk.optimize")}</span>
					<span class="text-caption text-text-muted">
						{t("dashboard.osk.optimize_hint")}
					</span>
				</span>
			</label>
		{/if}
	</div>
{:else}
	<label
		class={cn(
			"flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-layer-5 p-4 text-center text-body text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text",
			dragging && "bg-layer-2 text-text"
		)}
		ondragover={(e) => {
			e.preventDefault();
			dragging = true;
		}}
		ondragleave={() => (dragging = false)}
		ondrop={(e) => {
			e.preventDefault();
			dragging = false;
			pick(e.dataTransfer?.files[0]);
		}}
	>
		<Icon name="file-archive" class="size-6" />
		{label}
		<input
			type="file"
			accept=".osk"
			class="hidden"
			onchange={(e) => {
				pick(e.currentTarget.files?.[0]);
				e.currentTarget.value = ""; // allow picking the same file again
			}}
		/>
	</label>
{/if}
