<!-- A part rendered without the Accordion parts it must be placed within. -->
<script lang="ts">
	import { Accordion } from "#lib/components/accordion/index.js";

	let { part }: { part: "item" | "header" } = $props();
</script>

{#if part === "item"}
	<Accordion.Item />
{:else}
	<Accordion.Root><Accordion.Header /></Accordion.Root>
{/if}
