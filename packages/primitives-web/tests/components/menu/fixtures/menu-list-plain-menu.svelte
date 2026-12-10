<!--
  The `PlainMenu` (MenuList.test.tsx): a plain menu whose Popup (`data-testid="popup"`)
  holds a "Header" (unless `header` is false) and a Menu.List (`data-testid="list"`, `listId`)
  of `items` (`data-testid="item-<n>"`). `orientation` and `loopFocus` go to the Root.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootOrientation } from "#lib/components/menu/menu-types.js";

	let {
		orientation,
		listId,
		loopFocus,
		header = true,
		items = ["Rename", "Delete"],
	}: {
		orientation?: MenuRootOrientation;
		listId?: string;
		loopFocus?: boolean;
		header?: boolean;
		items?: string[];
	} = $props();
</script>

<Menu.Root {orientation} {loopFocus}>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="popup">
				{#if header}<div>Header</div>{/if}
				<Menu.List data-testid="list" id={listId}>
					{#each items as item, index (item)}
						<Menu.Item data-testid="item-{index + 1}">{item}</Menu.Item>
					{/each}
				</Menu.List>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
