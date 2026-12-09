<!--
  The MenuPopup labelling trees: an open menu whose popup has its own `aria-label`
  ("Commands", beside an "Actions" trigger), or renders a `<section>` labelled by a "Commands"
  span outside the menu (`render={<section aria-labelledby="commands-label" />}`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { variant }: { variant: "aria-label" | "render-labelledby" } = $props();
</script>

{#if variant === "aria-label"}
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup aria-label="Commands" />
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{:else}
	<Menu.Root open>
		<span id="commands-label">Commands</span>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#snippet render({ props, children })}
						<section {...props} aria-labelledby="commands-label">{@render children?.()}</section>
					{/snippet}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/if}
