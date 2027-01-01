<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import type { DeviceCredit } from "$convex/activity";
	import { intlLocale } from "$lib/i18n/core";
	import { locale, t } from "$lib/i18n/t.svelte";
	import {
		deviceDates,
		deviceImage,
		findColor,
		picksColor,
		type LinkedDevice
	} from "$lib/setup/setup";
	import { formatDay, timeAgo } from "@brskins/ui/dates";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import ReportDialog from "$comp/report-dialog.svelte";

	let {
		open = $bindable(),
		device,
		kind,
		color,
		dashboardHref,
		signedIn,
		credit
	}: {
		open: boolean;
		device: LinkedDevice;
		/** The kind of device, e.g. "Mouse". */
		kind: string;
		/** The color the player uses. */
		color: string | undefined;
		dashboardHref: string | undefined;
		signedIn: boolean;
		/** Who added and last edited it. Only staff pages have it. */
		credit?: DeviceCredit;
	} = $props();

	// The chips only swap the photo; the player's setup stays as it is.
	let previewColor = $state<string>();
	let reporting = $state(false);

	const shownColor = $derived(previewColor ?? color);
	const selected = $derived(findColor(device, shownColor));
	const image = $derived(deviceImage(device, shownColor));
	const dates = $derived(deviceDates(device));
	const addedBy = $derived(credit?.synced ? t("public.setup.device.otd_sync") : credit?.added_by);
	const added = $derived.by(() => {
		const date = formatDay(dates.added, intlLocale(locale()));
		if (!addedBy) return t("public.setup.device.added", { date });
		return t("public.setup.device.added_by", { date, name: addedBy });
	});
	const updated = $derived.by(() => {
		if (dates.updated === undefined) return undefined;
		const time = timeAgo(dates.updated, Date.now(), locale(), t("common.just_now"));
		if (!credit?.updated_by) return t("public.setup.device.updated", { time });
		return t("public.setup.device.updated_by", { time, name: credit.updated_by });
	});
	const loginHref = $derived(
		`${resolve("/auth/login")}?${new URLSearchParams({ from: page.url.href })}`
	);

	function report() {
		open = false;
		reporting = true;
	}

	function forgetPreview(isOpen: boolean) {
		if (!isOpen) previewColor = undefined;
	}
</script>

<Dialog.Root bind:open onOpenChangeComplete={forgetPreview}>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-sm">
		<!-- Padded on the right so a long name never runs under the close button. -->
		<Dialog.Header class="pr-10">
			<Dialog.Title class="break-words">{device.name}</Dialog.Title>
			<Dialog.Description>{kind}</Dialog.Description>
		</Dialog.Header>

		{#if image}
			<img
				src={image}
				alt={device.name}
				class="aspect-square w-full rounded-md bg-layer-2 object-contain"
			/>
		{/if}

		{#if picksColor(device)}
			<div role="group" aria-labelledby="device-colors" class="flex flex-wrap items-center gap-2">
				<span class="text-label text-text-muted" id="device-colors">
					{t("public.setup.device.colors")}
				</span>
				{#each device.colors ?? [] as option (option.name)}
					<Button
						size="sm"
						variant={selected === option ? "default" : "secondary"}
						aria-pressed={selected === option}
						onclick={() => (previewColor = option.name)}
					>
						{option.name}
					</Button>
				{/each}
			</div>
		{/if}

		<p class="text-caption break-words text-text-muted">
			{[added, updated].filter(Boolean).join(" · ")}
		</p>

		<div class="flex flex-wrap items-center justify-between gap-2">
			{#if signedIn}
				<Button variant="ghost" onclick={report}>
					<Icon name="flag" />
					{t("public.setup.device.report")}
				</Button>
			{:else}
				<!-- The login is a server route, so the browser has to load it itself. -->
				<Button variant="ghost" href={loginHref} data-sveltekit-reload>
					<Icon name="flag" />
					{t("public.setup.device.sign_in_to_report")}
				</Button>
			{/if}
			{#if dashboardHref}
				<Button variant="secondary" href={dashboardHref}>
					<Icon name="layout-dashboard" />
					{t("errors.report_form.dashboard")}
				</Button>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

{#if signedIn}
	<ReportDialog
		bind:open={reporting}
		target={{ type: "device", id: device._id, name: device.name }}
	/>
{/if}
