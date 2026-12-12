<script lang="ts">
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { staticMeta } from "$lib/meta";
</script>

<PageMeta
	meta={{
		...staticMeta("Privacy", "What BR Skins Hub stores and why.", page.url),
		ogTitle: "Privacy Policy"
	}}
/>

<main class="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8">
	<header class="flex flex-col gap-2">
		<h1 class="text-page-title">Privacy Policy</h1>
		<p class="text-caption text-text-muted">Last updated: November 12, 2026</p>
	</header>

	<section class="flex flex-col gap-2">
		<h2 class="text-section-title">What we store</h2>
		<p class="text-body text-text-muted">
			BR Skins Hub is a community site that lists Brazilian osu! players, the skins they use and
			their setups. When you log in with osu!, we store your osu! user ID, username (and previous
			usernames) and profile cover as provided by osu!, plus a count of profile views. Anything you
			add to your profile (bio, links, setup, settings, the skins you use) is stored so it can be
			shown on your public profile.
		</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-section-title">Cookies</h2>
		<p class="text-body text-text-muted">
			We use a single login cookie to keep you signed in, plus a short-lived one during the osu!
			login itself. There are no ads, analytics or tracking cookies.
		</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-section-title">Skin files</h2>
		<p class="text-body text-text-muted">
			Skin files are hosted on the site owner's Google Drive and preview images on UploadThing.
			Downloading a skin goes straight to those services. The site only accesses its owner's Google
			Drive, never yours.
		</p>
	</section>

	<section class="flex flex-col gap-2">
		<h2 class="text-section-title">Sharing and removal</h2>
		<p class="text-body text-text-muted">
			We don't sell or share your data. Profile information is public by design. To have your
			profile or data removed, contact the site owner on osu! or at vitor.nyash@proton.me.
		</p>
	</section>
</main>
