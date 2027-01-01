<script lang="ts">
	import { onMount, tick } from "svelte";
	import { toast } from "svelte-sonner";
	import { request, RequestError } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { logout } from "$lib/logout";
	import { isHandheld, lastUsedLabel, sessionName, sessionPlace, shortDate } from "$lib/sessions";
	import type { SessionItem } from "$lib/types";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { SettingsGroup, SettingsRow } from "@brskins/ui/settings";

	const guard = useGuard();

	let sessions = $state<SessionItem[] | null>(null);
	let failed = $state(false);
	let busy = $state(false);
	let list = $state<HTMLElement | null>(null);

	const current = $derived(sessions?.filter((s) => s.current) ?? []);
	const others = $derived(sessions?.filter((s) => !s.current) ?? []);

	const rowButton = "min-h-11 bg-layer-3 hover:bg-layer-4 min-[900px]:min-h-8";

	async function load() {
		failed = false;
		try {
			sessions = await request<SessionItem[]>("/api/me/sessions");
		} catch {
			failed = true;
		}
	}
	onMount(load);

	function details(session: SessionItem): string {
		const parts = [sessionPlace(session, t)];
		// This device is in use right now, so "last used" would say nothing.
		if (!session.current) {
			parts.push(lastUsedLabel(session.last_used_at, Date.now(), locale(), t));
		}
		const date = shortDate(session.created_at, locale());
		parts.push(t("profile.settings.sessions.since", { date }));
		return parts.join(" · ");
	}

	/** The removed row held the focus; hand it to the next button that doesn't log you out here. */
	async function moveFocus() {
		await tick();
		list?.querySelector<HTMLElement>("[data-next-focus]")?.focus();
	}

	function removeRow(id: string) {
		sessions = sessions?.filter((s) => s.id !== id) ?? null;
		void moveFocus();
	}

	function putBack(session: SessionItem) {
		const rows = [...(sessions ?? []), session];
		sessions = rows.sort((a, b) => b.last_used_at - a.last_used_at);
	}

	async function endOther(session: SessionItem) {
		removeRow(session.id);
		try {
			await request(`/api/me/sessions/${session.id}`, { method: "DELETE" });
		} catch (e) {
			const alreadyEnded = e instanceof RequestError && e.status === 404;
			if (!alreadyEnded) {
				putBack(session);
				toast.error((e as Error).message);
				return;
			}
		}
		toast.success(t("profile.settings.sessions.ended"));
	}

	// Both of these leave the page, so pending changes hold them back.
	async function endThis() {
		if (!guard.allow()) return;
		busy = true;
		await logout();
		busy = false;
	}

	async function endAll() {
		if (!guard.allow()) return;
		const ok = await askConfirm({
			title: t("profile.settings.sessions.confirm_title"),
			description: t("profile.settings.sessions.confirm_body"),
			confirmLabel: t("profile.settings.sessions.everywhere"),
			destructive: true
		});
		if (!ok) return;
		busy = true;
		try {
			await request("/api/me/sessions", { method: "DELETE" });
			window.location.href = "/";
		} catch (e) {
			toast.error((e as Error).message);
			busy = false;
		}
	}
</script>

{#snippet row(session: SessionItem)}
	{@const name = sessionName(session, t)}
	<div class="flex min-h-14 items-center gap-4 p-4">
		<Icon
			name={isHandheld(session.os) ? "smartphone" : "monitor"}
			class="size-5 shrink-0 text-text-muted"
		/>
		<div class="flex min-w-0 flex-1 flex-col gap-1 wrap-break-word">
			<span class="text-body-strong">{name}</span>
			<span id="session-{session.id}" class="text-caption text-text-muted">{details(session)}</span>
		</div>
		<Button
			variant="secondary"
			class={rowButton}
			disabled={busy}
			aria-label={t("profile.settings.sessions.logout_of", { name })}
			aria-describedby="session-{session.id}"
			data-next-focus={session.current ? undefined : true}
			onclick={() => (session.current ? endThis() : endOther(session))}
		>
			{t("profile.settings.sessions.logout")}
		</Button>
	</div>
{/snippet}

<!-- A row's shape while the list loads, so nothing jumps when it arrives. -->
{#snippet placeholder()}
	<div class="flex min-h-14 items-center gap-4 p-4">
		<span class="size-5 shrink-0 rounded-sm bg-layer-3"></span>
		<div class="flex min-w-0 flex-1 flex-col gap-1">
			<span class="w-40 max-w-full rounded-sm bg-layer-3 text-body-strong">&nbsp;</span>
			<span class="w-56 max-w-full rounded-sm bg-layer-3 text-caption">&nbsp;</span>
			<!-- Phones wrap the details onto a second line. -->
			<span class="w-24 rounded-sm bg-layer-3 text-caption min-[900px]:hidden">&nbsp;</span>
		</div>
		<span class="h-11 w-18 shrink-0 rounded-md bg-layer-3 min-[900px]:h-8"></span>
	</div>
{/snippet}

<div bind:this={list} class="flex flex-col gap-6" aria-busy={sessions === null && !failed}>
	{#if failed}
		<div class="flex flex-wrap items-center gap-4 rounded-lg bg-layer-2 p-4">
			<p role="alert" class="min-w-0 flex-1 text-body text-text-muted">
				{t("profile.settings.sessions.load_failed")}
			</p>
			<Button variant="secondary" class={rowButton} onclick={load}>
				{t("profile.settings.sessions.retry")}
			</Button>
		</div>
	{:else if sessions === null}
		<div
			class="flex flex-col rounded-lg bg-layer-2 motion-safe:animate-pulse [&>*+*]:shadow-[0_-1px_0_0_var(--layer-3)]"
			aria-hidden="true"
		>
			{@render placeholder()}
			{@render placeholder()}
		</div>
	{:else}
		{#if current.length > 0}
			<SettingsGroup title={t("profile.settings.sessions.this")}>
				{#each current as session (session.id)}
					{@render row(session)}
				{/each}
			</SettingsGroup>
		{/if}
		{#if others.length > 0}
			<SettingsGroup
				title={t("profile.settings.sessions.other")}
				description={t("profile.settings.sessions.hint")}
			>
				{#each others as session (session.id)}
					{@render row(session)}
				{/each}
			</SettingsGroup>
		{/if}
		<!-- No group title: it would only repeat the row's label. -->
		<div class="rounded-lg bg-layer-2">
			<SettingsRow
				label={t("profile.settings.sessions.everywhere")}
				description={t("profile.settings.sessions.everywhere_hint")}
				class="max-[900px]:flex-col max-[900px]:items-stretch"
			>
				<Button
					variant="ghost"
					class="min-h-11 text-error shadow-[inset_0_0_0_1px_var(--error)] hover:bg-layer-3 hover:text-error min-[900px]:min-h-8"
					disabled={busy}
					data-next-focus
					onclick={endAll}
				>
					<Icon name="log-out" />
					{t("profile.settings.sessions.everywhere")}
				</Button>
			</SettingsRow>
		</div>
	{/if}
</div>
