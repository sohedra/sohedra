<!--
	The server-rendered tree of the "server-side rendering" cases: an initially open Panel whose
	keyframe open animation comes from its class, or (`inline`) from its inline style.
-->
<script lang="ts">
	const PANEL_CONTENT = "This is panel content";
	import { Collapsible } from "#lib/components/collapsible/index.js";

	let { inline = false }: { inline?: boolean } = $props();
</script>

<Collapsible.Root defaultOpen>
	<Collapsible.Trigger>Trigger</Collapsible.Trigger>
	{#if inline}
		<Collapsible.Panel
			data-testid="panel"
			style="animation-duration: 100ms; animation-name: panel-slide-down; animation-timing-function: linear"
		>
			{PANEL_CONTENT}
		</Collapsible.Panel>
	{:else}
		<Collapsible.Panel class="animation-test-panel" data-testid="panel">
			{PANEL_CONTENT}
		</Collapsible.Panel>
	{/if}
</Collapsible.Root>
