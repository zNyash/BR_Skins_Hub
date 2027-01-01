<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import { can } from "$convex/lib/roles";
	import { playerPath } from "$lib/paths";
	import { request } from "$lib/api";
	import type { DashboardPlayer, DashboardSkin, EditedPlayer } from "$lib/types";
	import Avatar from "$comp/avatar.svelte";
	import { getPlayersList } from "../../context";
	import { askToEndSessions } from "../../end-sessions";
	import { parseTab, type EditorTab } from "../../editor-tab";
	import { reloadDashboard, reloadLists } from "../../kept-lists.svelte";
	import { setupFilled } from "../../lists";
	import DeleteDialog from "../../dialogs/delete-dialog.svelte";
	import EditorFrame from "../../components/editor-frame.svelte";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import LinksTab from "./links-tab.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { hasBlankLink } from "$lib/links";
	import {
		draftChanged,
		playerPatch,
		playerSkinItems,
		snapshotFromPlayer,
		type PlayerDraft
	} from "./player-fields";
	import ProfileTab from "./profile-tab.svelte";
	import SetupTab from "./setup-tab.svelte";
	import SkinsTab from "./skins-tab.svelte";

	let {
		item,
		players,
		skins
	}: {
		/** The player being edited, fetched fresh. The lists only fill suggestions and the dialog. */
		item: EditedPlayer;
		players: DashboardPlayer[];
		skins: DashboardSkin[];
	} = $props();

	const player = $derived(item.player);

	const ctx = getPlayersList();

	const editor = createDraft<PlayerDraft>({
		loaded: () => ({
			player: snapshotFromPlayer(player),
			skins: playerSkinItems(item.skins)
		}),
		isChanged: (draft, base) => draftChanged($state.snapshot(draft) as PlayerDraft, base),
		problem: (draft) => (hasBlankLink(draft.player.links) ? t("profile.links.blank") : null),
		send: (draft, base) =>
			request(`/api/players/${player._id}`, {
				method: "PATCH",
				body: playerPatch($state.snapshot(draft) as PlayerDraft, base)
			}),
		reload: reloadDashboard,
		get savedMessage() {
			return t("dashboard.players.saved");
		}
	});

	registerEditor(editor);
	const guard = useGuard();

	let deleteOpen = $state(false);

	const tab = $derived(parseTab(page.url.searchParams.get("tab")));

	// Counts follow the draft, so assigning skins or adding links shows up before saving.
	const tabs = $derived<{ id: EditorTab; label: string }[]>([
		{ id: "profile", label: t("dashboard.players.tab.profile") },
		{ id: "skins", label: t("dashboard.players.tab.skins", { count: editor.draft.skins.length }) },
		{
			id: "links",
			label: t("dashboard.players.tab.links", { count: editor.draft.player.links.length })
		},
		{ id: "setup", label: t("dashboard.players.tab.setup", { filled: setupFilled(player) }) }
	]);

	const tagSuggestions = $derived(
		[...new Set([...players, ...skins].flatMap((doc) => doc.tags ?? []))].sort()
	);

	async function sync() {
		// The reload would leave edits compared against data they weren't made from.
		if (!guard.allow()) return;
		try {
			await request("/api/players/sync", { method: "POST", body: { osu_id: player.osu_id } });
			toast.success(t("dashboard.players.synced"));
			await reloadDashboard();
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	// Admins use this editor too.
	const sessionItems = $derived(
		can(page.data.user?.role, "sessions.end")
			? [
					{
						label: t("dashboard.sessions.end"),
						onSelect: () => askToEndSessions(player.osu_id, player.name)
					}
				]
			: []
	);

	async function remove() {
		// Rejections are shown by the dialog, which then stays open.
		await request(`/api/players/${player._id}`, { method: "DELETE" });
		toast.success(t("dashboard.players.deleted"));
		// Edits to a deleted player have nowhere to go; dropping them lets the navigation through.
		editor.reset();
		// Leave first, so the editor doesn't flash "doesn't exist anymore" once the list reloads.
		// listHref is built with resolve() in the list layout.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(ctx.listHref());
		await reloadLists();
	}
</script>

<EditorFrame
	title={player.name}
	subtitle={t("dashboard.players.subtitle", { id: String(player.osu_id) })}
	cover={player.cover_url}
	menu={[
		{ label: t("dashboard.players.sync"), onSelect: sync },
		...sessionItems,
		{ label: t("dashboard.delete_menu"), onSelect: () => (deleteOpen = true), destructive: true }
	]}
	{tabs}
	{tab}
>
	{#snippet avatar()}
		<Avatar
			osuId={player.osu_id}
			name={player.name}
			hue={player.hue}
			avatarUrl={player.avatar_url}
			size="md"
		/>
	{/snippet}
	{#snippet actions()}
		<a
			href={playerPath(player.osu_id)}
			target="_blank"
			class="shrink-0 text-accent-color hover:underline"
		>
			{t("dashboard.players.view_profile")}
		</a>
	{/snippet}
	{#if tab === "profile"}
		<ProfileTab bind:draft={editor.draft} {tagSuggestions} />
	{:else if tab === "skins"}
		<SkinsTab bind:draft={editor.draft} allSkins={skins} />
	{:else if tab === "links"}
		<LinksTab bind:draft={editor.draft} />
	{:else}
		<SetupTab {player} />
	{/if}
</EditorFrame>

<DeleteDialog bind:open={deleteOpen} name={player.name} kind="player" onConfirm={remove} />
