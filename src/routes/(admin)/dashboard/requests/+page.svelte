<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyPanel from "../components/empty-panel.svelte";
</script>

<!-- An empty list fills the page itself (the layout's empty state), so this is only the hint. -->
<EmptyPanel icon="inbox" title={t("dashboard.requests.select")} />
