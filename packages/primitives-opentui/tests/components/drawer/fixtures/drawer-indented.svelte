<!-- An app that two drawers, open as the test says, indent. -->
<script lang="ts">
	import { Drawer } from "../../../../src/index.js";

	let {
		left,
		right,
		hasLeft = true,
		hasProvider = true,
	}: {
		log?: string[];
		left: boolean;
		right: boolean;
		/** Whether there is a left drawer. */
		hasLeft?: boolean;
		hasProvider?: boolean;
	} = $props();
</script>

{#snippet drawer(open: boolean)}
	<Drawer.Root {open} modal={false}>
		<Drawer.Portal>
			<Drawer.Popup top={10}><text>Drawer</text></Drawer.Popup>
		</Drawer.Portal>
	</Drawer.Root>
{/snippet}

{#snippet app()}
	<Drawer.IndentBackground id="behind">
		{#snippet children({ state })}<text>{state.active ? "deep" : "flat"}</text>{/snippet}
	</Drawer.IndentBackground>
	<Drawer.Indent>
		{#snippet render({ props, state, children })}
			<box {...props} id="app" left={state.active ? 2 : 0}>{@render children?.()}</box>
		{/snippet}
		<text>App</text>
		{#if hasLeft}{@render drawer(left)}{/if}
		{@render drawer(right)}
	</Drawer.Indent>
{/snippet}

{#if hasProvider}
	<Drawer.Provider>{@render app()}</Drawer.Provider>
{:else}
	{@render app()}
{/if}
