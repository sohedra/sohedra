<!-- DrawerProvider.test.tsx's `VisualStateCase` (and the registry case without the indent). -->
<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";

	import ProviderControls from "./drawer-provider-controls.svelte";

	let { showIndent = true, background = false }: { showIndent?: boolean; background?: boolean } =
		$props();
</script>

<Drawer.Provider>
	{#if background}<Drawer.IndentBackground data-testid="background" />{/if}
	{#if showIndent}<Drawer.Indent data-testid="indent" />{/if}
	<ProviderControls />
</Drawer.Provider>
