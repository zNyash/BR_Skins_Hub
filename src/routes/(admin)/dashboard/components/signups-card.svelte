<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import type { FunctionReturnType } from "convex/server";
	import type { api } from "$convex/_generated/api";
	import { AUTO_PROFILES_PER_HOUR } from "$convex/lib/autoProfile";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import { Card } from "@brskins/ui/card";
	import { Switch } from "@brskins/ui/primitives/switch";

	type Signups = FunctionReturnType<typeof api.siteSettings.signups>;

	// The Owner's brakes on sign-ups: automatic player pages, and logins for anyone who isn't staff.
	let { signups }: { signups: Signups } = $props();

	let busy = $state(false);

	const ROWS: { key: "auto_profiles" | "logins"; label: TKey; hint: TKey }[] = [
		{
			key: "auto_profiles",
			label: "dashboard.signups.auto_profiles",
			hint: "dashboard.signups.auto_profiles_hint"
		},
		{ key: "logins", label: "dashboard.signups.logins", hint: "dashboard.signups.logins_hint" }
	];

	async function set(key: "auto_profiles" | "logins", on: boolean) {
		busy = true;
		try {
			await request("/api/signups", { method: "PATCH", body: { [key]: on } });
			await invalidate("app:signups");
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<Card title={t("dashboard.signups.title")} icon="user-plus" level={2}>
	<div class="flex flex-col gap-2">
		{#each ROWS as row (row.key)}
			<label class="flex min-h-11 items-center gap-3 rounded-md bg-layer-2 px-3 py-2">
				<Switch
					aria-label={t(row.label)}
					checked={signups[row.key]}
					disabled={busy}
					onCheckedChange={(on) => set(row.key, on)}
				/>
				<span class="flex min-w-0 flex-1 flex-col">
					<span class="text-body-strong">{t(row.label)}</span>
					<span class="text-caption text-text-muted">{t(row.hint)}</span>
				</span>
			</label>
		{/each}
		<p class="text-caption text-text-muted">
			{t("dashboard.signups.made", {
				count: signups.created_last_hour,
				max: AUTO_PROFILES_PER_HOUR
			})}
		</p>
	</div>
</Card>
