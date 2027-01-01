<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Select from "@brskins/ui/primitives/select";
	import EmptyState from "../components/empty-state.svelte";
	import { askToEndSessions } from "../end-sessions";
	import { findOsuId } from "./team";
	import PageFrame from "../components/page-frame.svelte";

	let { data } = $props();

	const ROLE_LABELS = {
		admin: "public.staff.admin.label",
		moderator: "public.staff.moderator.label"
	} as const;
	type TeamRole = keyof typeof ROLE_LABELS;

	let who = $state("");
	let role = $state<TeamRole>("moderator");
	let busy = $state(false);

	async function save(osu_id: number, next: TeamRole) {
		await request("/api/team", { method: "POST", body: { osu_id, role: next } });
		await invalidate("app:team");
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const osu_id = findOsuId(who, data.lists.players);
		if (osu_id === null) return void toast.error(t("dashboard.team.no_player"));
		busy = true;
		try {
			await save(osu_id, role);
			toast.success(t("dashboard.team.added", { role: t(ROLE_LABELS[role]) }));
			who = "";
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}

	async function remove(osu_id: number) {
		try {
			await request("/api/team", { method: "DELETE", body: { osu_id } });
			await invalidate("app:team");
		} catch (e) {
			toast.error((e as Error).message);
		}
	}
</script>

<PageFrame title={t("dashboard.section.team")}>
	<Card title={t("dashboard.team.add_title")} icon="user-plus" level={2}>
		<form class="flex flex-wrap items-end gap-3" onsubmit={add}>
			<label class="flex min-w-48 flex-1 flex-col gap-2 text-label">
				{t("dashboard.team.who")}
				<Input
					class="bg-layer-2"
					placeholder={t("dashboard.team.who_placeholder")}
					bind:value={who}
				/>
			</label>
			<div class="flex flex-col gap-2">
				<span class="text-label" id="team-role">{t("dashboard.team.role")}</span>
				<Select.Root type="single" bind:value={role}>
					<Select.Trigger class="w-36 bg-layer-2" aria-labelledby="team-role">
						{t(ROLE_LABELS[role])}
					</Select.Trigger>
					<Select.Content>
						<Select.Item value="moderator">{t(ROLE_LABELS.moderator)}</Select.Item>
						<Select.Item value="admin">{t(ROLE_LABELS.admin)}</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>
			<Button type="submit" disabled={!who.trim() || busy}>{t("dashboard.team.add")}</Button>
		</form>
		<p class="text-caption text-text-muted">
			{t("dashboard.team.roles_text")}
		</p>
	</Card>

	<Card title={t("dashboard.team.list_title")} icon="shield" level={2}>
		{#if data.team.length === 0}
			<EmptyState
				icon="shield"
				title={t("dashboard.team.nobody")}
				text={t("dashboard.team.just_you")}
			/>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each data.team as member (member.osu_id)}
					{@const name = member.name ?? t("dashboard.team.osu_id", { id: String(member.osu_id) })}
					<li class="flex flex-wrap items-center gap-3 rounded-md bg-layer-2 p-3">
						<span class="min-w-0 flex-1 truncate text-body-strong">
							{name}
						</span>
						<Select.Root
							type="single"
							value={member.role}
							onValueChange={(next) =>
								save(member.osu_id, next as TeamRole).catch((e) => toast.error(e.message))}
						>
							<Select.Trigger
								class="w-36 bg-layer-3"
								aria-label={t("dashboard.team.role_of", {
									name: member.name ?? String(member.osu_id)
								})}
							>
								{t(ROLE_LABELS[member.role])}
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="moderator">{t(ROLE_LABELS.moderator)}</Select.Item>
								<Select.Item value="admin">{t(ROLE_LABELS.admin)}</Select.Item>
							</Select.Content>
						</Select.Root>
						<Button
							variant="ghost"
							size="sm"
							class="hover:bg-layer-3"
							onclick={() => askToEndSessions(member.osu_id, name)}
						>
							{t("dashboard.sessions.end")}
						</Button>
						<Button
							variant="ghost"
							size="sm"
							class="hover:bg-layer-3"
							onclick={() => remove(member.osu_id)}
						>
							{t("dashboard.remove")}
						</Button>
					</li>
				{/each}
			</ul>
		{/if}
	</Card>
</PageFrame>
