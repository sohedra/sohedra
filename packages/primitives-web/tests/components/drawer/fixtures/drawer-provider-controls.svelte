<!-- The `ProviderControls`: buttons that write the provider's visual state. -->
<script lang="ts">
	import { DrawerProviderContext } from "#lib/components/drawer/drawer-context.js";

	const context = DrawerProviderContext.getOr(null);
</script>

{#if context}
	<button onclick={() => context.setVisualState({ swipeProgress: 0.5, frontmostHeight: 120 })}>
		Set visual state
	</button>
	<button onclick={() => context.setVisualState({ swipeProgress: 0 })}>Clear progress</button>
	<button onclick={() => context.setVisualState({ frontmostHeight: 0 })}>Clear height</button>
	<button
		onclick={() => context.setVisualState({ swipeProgress: Number.NaN, frontmostHeight: Infinity })}
	>
		Set invalid visual state
	</button>
{/if}
