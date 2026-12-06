<script lang="ts">
	import { page } from "$app/state";
	import { playerPath } from "$lib/paths";
	import { osuAvatar } from "$lib/osu";
	import { Icon } from "@brskins/ui/icon";
	import IOsuStandard from "$comp/icons/i-osu-standard.svelte";
	import * as Avatar from "@brskins/ui/primitives/avatar";
	import { Button } from "@brskins/ui/primitives/button";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";

	const user = $derived(page.data.user);
	const initials = $derived(user?.username?.slice(0, 2) ?? "");

	async function logout() {
		await fetch("/auth/logout", { method: "POST" });
		window.location.href = "/";
	}

	async function login() {
		const currentUrl = window.location.href;
		const loginUrl = new URL("/auth/login", window.location.origin);
		loginUrl.searchParams.set("from", currentUrl);

		window.location.href = loginUrl.toString();
	}
</script>

<div>
	{#if user}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger
				class="group/avatar flex items-center justify-center rounded-md p-1 hover:bg-layer-2"
			>
				<Avatar.Root class="group-hover/avatar:brightness-110">
					<Avatar.Image src={osuAvatar(user.osu_id)} alt={user.username} />
					<Avatar.Fallback>{initials}</Avatar.Fallback>
				</Avatar.Root>
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end">
				<DropdownMenu.Group>
					<a href={playerPath(user.osu_id)} class="contents">
						<DropdownMenu.Item>
							<Icon name="user-round" class="size-4" />
							Skin Page
						</DropdownMenu.Item>
					</a>
					{#if user.player_id}
						<a href="{playerPath(user.osu_id)}?tab=settings" class="contents">
							<DropdownMenu.Item>
								<Icon name="settings" class="size-4" />
								Settings
							</DropdownMenu.Item>
						</a>
					{/if}
					<a href="https://osu.ppy.sh/users/{user.osu_id}" target="_blank" class="contents">
						<DropdownMenu.Item>
							<IOsuStandard class="size-4" />
							osu! Profile
						</DropdownMenu.Item>
					</a>
					<DropdownMenu.Separator />
					<DropdownMenu.Item onSelect={logout}>
						<Icon name="log-out" class="size-4" />
						Logout
					</DropdownMenu.Item>
				</DropdownMenu.Group>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{:else}
		<Button variant="ghost" onclick={login}>
			<IOsuStandard class="size-4" />
			Log in
		</Button>
	{/if}
</div>
