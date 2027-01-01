<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyPanel from "../components/empty-panel.svelte";
</script>

<!-- The list's header has the New button, so the hint doesn't repeat it. -->
<EmptyPanel icon="palette" title={t("dashboard.skins.select")} />
