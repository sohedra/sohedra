<!--
  The menus of the lazy flipping cases: an open menu with a trigger and an empty Popup, or,
  with `filterable`, the same menu in a Menu.FilterProvider with a Menu.Input in the Popup.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { filterable = false }: { filterable?: boolean } = $props();
</script>

{#snippet menu()}
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if filterable}<Menu.Input aria-label="Filter" />{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if filterable}
	<Menu.FilterProvider>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
