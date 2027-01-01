<script lang="ts">
	import { toast } from "svelte-sonner";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import type { OwnPageSettings } from "$lib/types";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import { SELF_DELETE_NOTICE_DAYS } from "$convex/lib/autoProfile";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import { SettingsGroup, SettingsRow } from "@brskins/ui/settings";

	let {
		ownPage,
		pageLetsGo,
		reload
	}: {
		ownPage: OwnPageSettings;
		pageLetsGo: () => boolean;
		reload: () => Promise<unknown>;
	} = $props();

	const guard = useGuard();

	let busy = $state(false);
	let typing = $state(false);
	let typed = $state("");

	const hidden = $derived(ownPage.disabled_at !== undefined);
	// The name the delete has to be confirmed with: the osu! username the session logged in as.
	const username = $derived(page.data.user?.username ?? ownPage.name);
	const matches = $derived(typed.trim().toLowerCase() === username.toLowerCase());

	// Both act right away after their confirm; they never wait for the save bar.
	async function setHidden(disabled: boolean) {
		busy = true;
		try {
			await request("/api/me/page", { method: "POST", body: { disabled } });
			await reload();
			toast.success(t(disabled ? "profile.page.hidden_toast" : "profile.page.shown_toast"));
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}

	async function startDelete() {
		// Deleting leaves the page, so edits underneath are shown first.
		if (!pageLetsGo()) return;
		const ok = await askConfirm({
			title: t("profile.page.delete_confirm_title"),
			description: t("profile.page.delete_confirm_body", { days: SELF_DELETE_NOTICE_DAYS }),
			confirmLabel: t("profile.page.delete_continue"),
			destructive: true
		});
		if (!ok) return;
		typed = "";
		typing = true;
	}

	async function confirmDelete(e: SubmitEvent) {
		e.preventDefault();
		if (!matches) return;
		busy = true;
		try {
			await request("/api/me/page", { method: "DELETE", body: { username: typed } });
			typing = false;
			toast.success(t("profile.page.deleted_toast"));
			// The page is gone, so its pending settings are too; they'd only block leaving.
			guard.reset();
			await goto(resolve("/"), { invalidateAll: true });
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<SettingsGroup
	title={t("profile.settings.visibility.title")}
	description={t("profile.settings.visibility.text")}
>
	<SettingsRow
		label={t(hidden ? "profile.page.show" : "profile.page.hide")}
		description={t(hidden ? "profile.page.hidden_hint" : "profile.page.hide_hint")}
	>
		<Button
			variant="secondary"
			class="bg-layer-3 hover:bg-layer-4"
			disabled={busy}
			onclick={() => setHidden(!hidden)}
		>
			<Icon name={hidden ? "eye" : "eye-off"} />
			{t(hidden ? "profile.page.show" : "profile.page.hide")}
		</Button>
	</SettingsRow>
</SettingsGroup>

<SettingsGroup
	danger
	title={t("profile.settings.danger.title")}
	description={t("profile.settings.danger.text")}
>
	<SettingsRow
		label={t("profile.page.delete")}
		description={t("profile.page.delete_hint", { days: SELF_DELETE_NOTICE_DAYS })}
	>
		<Button
			variant="ghost"
			class="text-error shadow-[inset_0_0_0_1px_var(--error)] hover:bg-layer-3 hover:text-error"
			disabled={busy}
			onclick={startDelete}
		>
			<Icon name="trash-2" />
			{t("profile.page.delete")}
		</Button>
	</SettingsRow>
</SettingsGroup>

<Dialog.Root bind:open={typing}>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>{t("profile.page.delete_type_title")}</Dialog.Title>
			<Dialog.Description
				>{t("profile.page.delete_type_body", { name: username })}</Dialog.Description
			>
		</Dialog.Header>
		<form id="delete-page-form" onsubmit={confirmDelete}>
			<Input
				class="bg-layer-2"
				autocomplete="off"
				aria-label={t("profile.page.delete_type_label")}
				placeholder={username}
				bind:value={typed}
			/>
		</form>
		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button
				form="delete-page-form"
				type="submit"
				variant="destructive"
				disabled={!matches || busy}
			>
				{#if busy}<Icon name="loader-circle" class="animate-spin" />{/if}
				{t("profile.page.delete")}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
