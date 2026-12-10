<!-- MenuRoot.test.tsx's `ReportingMenu`: `inserted` adds an item before the others. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		onItemHighlighted,
		inserted = false,
	}: Pick<MenuRootProps, "onItemHighlighted"> & { inserted?: boolean } = $props();
</script>

<Menu.Root {onItemHighlighted}>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if inserted}<Menu.Item>Archive</Menu.Item>{/if}
				<Menu.Item>One</Menu.Item>
				<Menu.Item>Two</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
