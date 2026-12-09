<!--
  A submenu trigger rendered as a disabled `<button>` through its `render` snippet
  (`render={<button type="button" disabled />}`), without the `disabled` prop.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { withTrigger = false }: { withTrigger?: boolean } = $props();
</script>

<Menu.Root open>
	{#if withTrigger}<Menu.Trigger>Open menu</Menu.Trigger>{/if}
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if withTrigger}<Menu.Item>1</Menu.Item>{/if}
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger nativeButton>
						{#snippet render({ props, children })}
							<button type="button" {...props} disabled>{@render children?.()}</button>
						{/snippet}
						Open submenu
					</Menu.SubmenuTrigger>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
