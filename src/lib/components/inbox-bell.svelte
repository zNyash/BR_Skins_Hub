<script lang="ts">
	import { untrack } from "svelte";
	import { MediaQuery } from "svelte/reactivity";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { intlLocale } from "$lib/i18n/core";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import * as Drawer from "@brskins/ui/primitives/drawer";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { cn } from "@brskins/ui/utils";
	import { messageText } from "./inbox-message";

	// `rail`: laid out like the dashboard rail's rows, the label shown with the others (`labelClass`).
	// `sheet`: always the bottom sheet (the dashboard's phone layout goes up to 900px).
	// `open` + `trigger={false}`: someone else opens the sheet (the dashboard nav drawer's bell).
	let {
		class: className,
		rail = false,
		labelClass = "",
		sheet = false,
		trigger = true,
		open: sheetOpen = $bindable(false)
	}: {
		class?: string;
		rail?: boolean;
		labelClass?: string;
		sheet?: boolean;
		trigger?: boolean;
		open?: boolean;
	} = $props();

	const inbox = $derived(page.data.inbox);
	const unread = $derived(inbox?.unread ?? 0);
	// Phones get a bottom sheet: a popover next to a navbar icon has no room there.
	const phone = new MediaQuery("max-width: 639px", false);
	const asSheet = $derived(sheet || phone.current);
	// Opening the sheet (from here or from outside) marks the messages read.
	$effect(() => {
		if (sheetOpen) untrack(opened);
	});
	// Messages that were unread when the panel opened keep their dot while it stays open.
	let fresh = $state<Set<string>>(new Set());

	async function opened() {
		if (!inbox || unread === 0) return;
		fresh = new Set(inbox.messages.filter((m) => m.read_at === undefined).map((m) => m._id));
		try {
			await request("/api/me/inbox", { method: "PATCH" });
			await invalidate("app:inbox");
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	async function remove(id: string) {
		try {
			await request(`/api/me/inbox/${id}`, { method: "DELETE" });
			await invalidate("app:inbox");
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	const name = $derived(unread > 0 ? t("inbox.unread", { count: unread }) : t("inbox.label"));
</script>

{#snippet bell()}
	<span class="relative flex w-5 shrink-0 justify-center">
		<Icon name="bell" class="size-5" />
		{#if unread > 0}
			<span
				class="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-accent-color ring-2 ring-surface"
			></span>
		{/if}
	</span>
{/snippet}

{#snippet messages()}
	{#if !inbox || inbox.messages.length === 0}
		<p class="p-4 text-center text-body text-text-muted">{t("inbox.empty")}</p>
	{:else}
		<ul class="flex flex-col gap-1 p-2">
			{#each inbox.messages as m (m._id)}
				{@const text = messageText(m, t)}
				<li class="group/msg relative flex items-start gap-2 rounded-md p-2 hover:bg-layer-3">
					<span
						class={cn(
							"mt-2 size-2 shrink-0 rounded-full",
							fresh.has(m._id) ? "bg-accent-color" : "bg-transparent"
						)}
					></span>
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						{#if text.href}
							<a
								href={resolve(text.href as "/")}
								class="text-body-strong text-text after:absolute after:inset-0 hover:underline"
								onclick={() => (sheetOpen = false)}>{text.title}</a
							>
						{:else}
							<p class="text-body-strong text-text">{text.title}</p>
						{/if}
						{#if text.body}
							<p class="text-caption break-words whitespace-pre-line text-text-muted">
								{text.body}
							</p>
						{/if}
						<RelativeTime
							class="text-caption text-text-muted"
							timestamp={m.created_at}
							locale={intlLocale(locale())}
							justNowLabel={t("common.just_now")}
						/>
					</div>
					<button
						type="button"
						class="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-layer-4 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color"
						aria-label={t("inbox.delete")}
						title={t("inbox.delete")}
						onclick={() => remove(m._id)}
					>
						<Icon name="x" class="size-4" />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet triggerContent()}
	{@render bell()}
	{#if rail}
		<span class={cn("flex-1 text-left", labelClass)}>{t("inbox.label")}</span>
	{/if}
{/snippet}

{#if inbox}
	{#if asSheet}
		{#if trigger}
			<button
				type="button"
				class={className}
				aria-label={name}
				title={name}
				onclick={() => (sheetOpen = true)}
			>
				{@render triggerContent()}
			</button>
		{/if}
		<Drawer.Root bind:open={sheetOpen}>
			<Drawer.Content class="pb-[env(safe-area-inset-bottom)]">
				<Drawer.Title class="px-4 pt-4 text-body-strong">{t("inbox.label")}</Drawer.Title>
				<div class="overflow-y-auto">{@render messages()}</div>
			</Drawer.Content>
		</Drawer.Root>
	{:else}
		<Popover
			hover={false}
			onopen={opened}
			class="max-h-[min(32rem,80dvh)] w-80 overflow-y-auto"
			aria-label={t("inbox.label")}
		>
			{#snippet trigger(props)}
				<button {...props} type="button" class={className} aria-label={name} title={name}>
					{@render triggerContent()}
				</button>
			{/snippet}
			{@render messages()}
		</Popover>
	{/if}
{/if}
