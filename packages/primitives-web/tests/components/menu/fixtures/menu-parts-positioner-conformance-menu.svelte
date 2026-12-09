<!-- The `createComponent` for `positionerConformanceTests` in MenuPositioner.test.tsx: a menu with its local `Trigger` (`render={<div />}`, `nativeButton={false}`), and the popup content… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPopupProps,
		MenuPositionerProps,
		MenuRootChangeEventDetails,
		MenuRootProps,
		MenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		root = {},
		trigger = {},
		positioner = {},
		popup = {},
		viewport = false,
	}: {
		root?: Partial<MenuRootProps>;
		trigger?: Partial<MenuTriggerProps>;
		positioner?: Partial<MenuPositionerProps>;
		popup?: Partial<MenuPopupProps>;
		viewport?: boolean;
	} = $props();

	function onOpenChange(next: boolean, eventDetails: MenuRootChangeEventDetails) {
		if (root.open !== undefined && next !== root.open) {
			eventDetails.cancel();
		}
	}
</script>

<Menu.Root {...root} {onOpenChange}>
	<Menu.Trigger {...trigger} nativeButton={false}>
		Trigger
		{#snippet render({ props, children })}
			<div {...props}>{@render children?.()}</div>
		{/snippet}
	</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner {...positioner}>
			<Menu.Popup {...popup}>
				{#if viewport}
					<Menu.Viewport>Popup</Menu.Viewport>
				{:else}
					Popup
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
