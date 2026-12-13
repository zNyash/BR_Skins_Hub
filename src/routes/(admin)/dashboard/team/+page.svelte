<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Select from "@brskins/ui/primitives/select";
	import EmptyState from "../components/empty-state.svelte";
	import { findOsuId } from "./team";

	let { data } = $props();

	const ROLE_LABELS = { admin: "Admin", moderator: "Moderator" } as const;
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
		const osu_id = findOsuId(who, data.players);
		if (osu_id === null) return void toast.error("No player with that name; use their osu! id");
		busy = true;
		try {
			await save(osu_id, role);
			toast.success(`Added as ${ROLE_LABELS[role]}`);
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

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">Team</h1>

		<Card title="Add someone" icon="user-plus" level={2}>
			<form class="flex flex-wrap items-end gap-3" onsubmit={add}>
				<label class="flex min-w-48 flex-1 flex-col gap-2 text-label">
					osu! name or id
					<Input class="bg-layer-2" placeholder="e.g. NYASH or 12976255" bind:value={who} />
				</label>
				<div class="flex flex-col gap-2">
					<span class="text-label" id="team-role">Role</span>
					<Select.Root type="single" bind:value={role}>
						<Select.Trigger class="w-36 bg-layer-2" aria-labelledby="team-role">
							{ROLE_LABELS[role]}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="moderator">Moderator</Select.Item>
							<Select.Item value="admin">Admin</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
				<Button type="submit" disabled={!who.trim() || busy}>Add</Button>
			</form>
			<p class="text-caption text-text-muted">
				Moderators work the request queue and file reports. Admins also edit and delete players,
				skins and devices. Only you give badges, see deleted items and manage the team.
			</p>
		</Card>

		<Card title="Admins and Moderators" icon="shield" level={2}>
			{#if data.team.length === 0}
				<EmptyState icon="shield" title="Nobody yet" text="It's just you, the Owner." />
			{:else}
				<ul class="flex flex-col gap-2">
					{#each data.team as member (member.osu_id)}
						<li class="flex flex-wrap items-center gap-3 rounded-md bg-layer-2 p-3">
							<span class="min-w-0 flex-1 truncate text-body-strong">
								{member.name ?? `osu! ${member.osu_id}`}
							</span>
							<Select.Root
								type="single"
								value={member.role}
								onValueChange={(next) =>
									save(member.osu_id, next as TeamRole).catch((e) => toast.error(e.message))}
							>
								<Select.Trigger
									class="w-36 bg-layer-3"
									aria-label="Role of {member.name ?? member.osu_id}"
								>
									{ROLE_LABELS[member.role]}
								</Select.Trigger>
								<Select.Content>
									<Select.Item value="moderator">Moderator</Select.Item>
									<Select.Item value="admin">Admin</Select.Item>
								</Select.Content>
							</Select.Root>
							<Button
								variant="ghost"
								size="sm"
								class="hover:bg-layer-3"
								onclick={() => remove(member.osu_id)}
							>
								Remove
							</Button>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>
	</div>
</div>
