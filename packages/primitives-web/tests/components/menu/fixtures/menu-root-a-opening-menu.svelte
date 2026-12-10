<!--
  The `TestMenu` of the MenuRoot.test.tsx `opening` block. `deferItems` wraps the items in
  `RenderNextMicrotask`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	import RenderNextMicrotask from "./menu-root-a-render-next-microtask.svelte";

	let { deferItems = false }: { deferItems?: boolean } = $props();
</script>

{#snippet items()}
	<Menu.Item>One</Menu.Item>
	<Menu.Item>Two</Menu.Item>
{/snippet}

<Menu.Root>
	<Menu.Trigger data-testid="trigger">Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if deferItems}
					<RenderNextMicrotask>{@render items()}</RenderNextMicrotask>
				{:else}
					{@render items()}
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
