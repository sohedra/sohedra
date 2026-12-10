<!--
  A scroll area (a Root and a Viewport) in a CSPProvider with `providerProps` when given, without
  one otherwise: the demo's part that renders the style hiding the native scrollbar is Select's
  popup, and this puts the style on the scroll area's own.
-->
<script lang="ts">
	import { CSPProvider } from "#lib/components/csp-provider/index.js";
	import { ScrollArea } from "#lib/components/scroll-area/index.js";

	let { providerProps }: { providerProps?: CSPProvider.Props } = $props();
</script>

{#snippet area()}
	<ScrollArea.Root>
		<ScrollArea.Viewport data-testid="viewport" />
	</ScrollArea.Root>
{/snippet}

{#if providerProps}
	<CSPProvider {...providerProps}>{@render area()}</CSPProvider>
{:else}
	{@render area()}
{/if}
