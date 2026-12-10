<!--
  An open menu with a group whose label renders its own element: with `id` set, the element's id;
  with `removeId`, an element that drops the id it is given.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { id, removeId = false }: { id?: string; removeId?: boolean } = $props();
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Group>
					<Menu.GroupLabel>
						{#snippet render({ props, children })}
							<div {...props} id={removeId ? undefined : (id ?? props.id)}>
								{@render children?.()}
							</div>
						{/snippet}
						Test group
					</Menu.GroupLabel>
				</Menu.Group>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
