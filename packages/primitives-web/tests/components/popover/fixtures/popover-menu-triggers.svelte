<!--
  An initially open Popover whose popup holds two detached triggers of one menu, each with its own
  payload; the Menu.Root sits inside the Popover.Root and shows the payload in its item.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import type { PopoverRootProps } from "#lib/components/popover/popover-types.js";

	let { onOpenChange }: { onOpenChange?: PopoverRootProps["onOpenChange"] } = $props();

	const menuHandle = Menu.createHandle();
</script>

<Popover.Root defaultOpen {onOpenChange}>
	<Popover.Trigger>Popover</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover-popup">
				<Menu.Trigger handle={menuHandle} id="menu-trigger-1" payload={1}>Menu 1</Menu.Trigger>
				<Menu.Trigger handle={menuHandle} id="menu-trigger-2" payload={2}>Menu 2</Menu.Trigger>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
	<Menu.Root handle={menuHandle}>
		{#snippet children({ payload })}
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="menu-popup">
						<Menu.Item>{`Item ${String(payload)}`}</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		{/snippet}
	</Menu.Root>
</Popover.Root>
