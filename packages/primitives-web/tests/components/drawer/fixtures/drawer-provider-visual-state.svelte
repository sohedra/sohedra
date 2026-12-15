<!-- The `VisualStateCase`: a provider with an Indent and buttons that write its visual state. -->
<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";

	import ProviderControls from "./drawer-provider-controls.svelte";

	let { showIndent = true }: { showIndent?: boolean } = $props();
</script>

<Drawer.Provider>
	{#if showIndent}<Drawer.Indent data-testid="indent" />{/if}
	<ProviderControls />
</Drawer.Provider>
