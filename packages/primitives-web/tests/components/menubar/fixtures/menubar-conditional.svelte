<!--
  A menubar whose File menu renders only while `show`: it can unmount while open. Edit and View
  stay.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import { Menubar } from "#lib/components/menubar/index.js";

	let { show = true }: { show?: boolean } = $props();
</script>

{#snippet menu(id: string, label: string)}
	<Menu.Root>
		<Menu.Trigger data-testid={`${id}-trigger`}>{label}</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner data-testid={`${id}-menu`}>
				<Menu.Popup><Menu.Item>Item</Menu.Item></Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<Menubar style="display: flex">
	{#if show}{@render menu("file", "File")}{/if}
	{@render menu("edit", "Edit")}
	{@render menu("view", "View")}
</Menubar>
