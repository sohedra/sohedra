<!--
  MenuRoot.test.tsx's `prop: highlightItemOnHover` tree: a controlled-open Menu.Root (bound
  `open`) without a trigger, and three items.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		highlightItemOnHover,
		onItemHighlighted,
	}: Pick<MenuRootProps, "highlightItemOnHover" | "onItemHighlighted"> = $props();

	let open = $state(true);
</script>

<Menu.Root bind:open {highlightItemOnHover} {onItemHighlighted}>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item data-testid="item-1">Item 1</Menu.Item>
				<Menu.Item data-testid="item-2">Item 2</Menu.Item>
				<Menu.Item data-testid="item-3">Item 3</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
