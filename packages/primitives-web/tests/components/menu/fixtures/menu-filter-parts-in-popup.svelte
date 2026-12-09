<!--
  The `renderInPopup`: a filterable menu (open) whose Popup holds a Menu.Input (unless
  `withInput` is false), then a Menu.Clear labelled "Clear filter" (`clear`) or nothing.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuFilterProviderProps } from "#lib/components/menu/menu-types.js";

	let {
		filterProps = {},
		withInput = true,
		clear = false,
	}: {
		filterProps?: Partial<MenuFilterProviderProps>;
		withInput?: boolean;
		clear?: boolean;
	} = $props();
</script>

<Menu.FilterProvider {...filterProps}>
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if withInput}<Menu.Input aria-label="Filter" />{/if}
					{#if clear}<Menu.Clear aria-label="Clear filter" />{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
