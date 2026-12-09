<!--
  A Menu, Popover and Dialog trigger, inside a Toolbar.Root (a composite) or not, without a
  Toolbar.Button around them.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import { Toolbar } from "#lib/components/toolbar/index.js";

	let { inToolbar = true }: { inToolbar?: boolean } = $props();
</script>

{#snippet triggers()}
	<Menu.Root>
		<Menu.Trigger data-testid="menu-trigger">Menu</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="menu"><Menu.Item>Item</Menu.Item></Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<Popover.Root>
		<Popover.Trigger data-testid="popover-trigger">Popover</Popover.Trigger>
	</Popover.Root>
	<Dialog.Root>
		<Dialog.Trigger data-testid="dialog-trigger">Dialog</Dialog.Trigger>
	</Dialog.Root>
{/snippet}

{#if inToolbar}
	<Toolbar.Root>{@render triggers()}</Toolbar.Root>
{:else}
	{@render triggers()}
{/if}
