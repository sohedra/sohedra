<!-- DrawerProvider.test.tsx's `ProviderControls`: buttons that write the provider's registry and visual state. -->
<script lang="ts">
	import { DrawerProviderContext } from "#lib/components/drawer/drawer-context.js";

	const manualDrawer = {};
	const missingDrawer = {};
	const context = DrawerProviderContext.getOr(null);
</script>

{#if context}
	<button onclick={() => context.setDrawerOpen(manualDrawer, true)}>Register open</button>
	<button onclick={() => context.setDrawerOpen(manualDrawer, false)}>Register closed</button>
	<button onclick={() => context.removeDrawer(manualDrawer)}>Remove registered</button>
	<button onclick={() => context.removeDrawer(missingDrawer)}>Remove missing</button>
	<button onclick={() => context.setVisualState({ swipeProgress: 0.5, frontmostHeight: 120 })}
		>Set visual state</button
	>
	<button onclick={() => context.setVisualState({ swipeProgress: 0 })}>Clear progress</button>
	<button onclick={() => context.setVisualState({ frontmostHeight: 0 })}>Clear height</button>
	<button
		onclick={() => context.setVisualState({ swipeProgress: Number.NaN, frontmostHeight: Infinity })}
		>Set invalid visual state</button
	>
{/if}
