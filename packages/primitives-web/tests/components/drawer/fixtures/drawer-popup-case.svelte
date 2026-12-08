<!--
  The single-drawer trees: `variant` "no-viewport" (a Popup straight in the Portal), "focus" (a
  page input and a non-modal drawer with a trigger and an input), "empty-render" (a Popup whose
  `render` snippet renders nothing).
-->
<script lang="ts">
	import type { DrawerPopupProps } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		variant,
		popupProps = {},
	}: {
		variant: "no-viewport" | "focus" | "empty-render";
		popupProps?: Partial<DrawerPopupProps>;
	} = $props();
</script>

{#if variant === "no-viewport"}
	<Drawer.Root open>
		<Drawer.Portal><Drawer.Popup>Drawer</Drawer.Popup></Drawer.Portal>
	</Drawer.Root>
{:else if variant === "focus"}
	<input aria-label="Page input" />
	<Drawer.Root modal={false}>
		<Drawer.Trigger>Open</Drawer.Trigger>
		<Drawer.Portal>
			<Drawer.Viewport>
				<Drawer.Popup data-testid="popup" {...popupProps}>
					<input data-testid="popup-input" />
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{:else}
	<Drawer.Root open modal={false}>
		<Drawer.Portal>
			<Drawer.Viewport>
				<Drawer.Popup>
					{#snippet render()}{/snippet}
					Drawer
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{/if}
