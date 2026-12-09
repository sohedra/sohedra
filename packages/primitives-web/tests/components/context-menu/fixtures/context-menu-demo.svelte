<!--
  The canonical ContextMenu: Root, Trigger, Portal > Positioner > Popup, a props object per part,
  with an optional item and backdrop. `showTrigger` unmounts the trigger; `triggerAsButton`
  renders it as a `<button>`.
-->
<script lang="ts">
	import type {
		ContextMenuPositionerProps,
		ContextMenuRootProps,
		ContextMenuTriggerProps,
	} from "#lib/components/context-menu/context-menu-types.js";
	import { ContextMenu } from "#lib/components/context-menu/index.js";

	let {
		rootProps = {},
		triggerProps = {},
		positionerProps = {},
		open = $bindable(),
		showTrigger = true,
		triggerAsButton = false,
		withItem = false,
		withBackdrop = false,
		popupStyle,
	}: {
		rootProps?: Partial<ContextMenuRootProps>;
		triggerProps?: Partial<ContextMenuTriggerProps>;
		positionerProps?: Partial<ContextMenuPositionerProps>;
		open?: boolean;
		showTrigger?: boolean;
		triggerAsButton?: boolean;
		withItem?: boolean;
		withBackdrop?: boolean;
		popupStyle?: string;
	} = $props();
</script>

<ContextMenu.Root bind:open {...rootProps}>
	{#if showTrigger}
		{#if triggerAsButton}
			<ContextMenu.Trigger {...triggerProps}>
				{#snippet render({ props, children })}
					<button {...props}>{@render children?.()}</button>
				{/snippet}
				Surface
			</ContextMenu.Trigger>
		{:else}
			<ContextMenu.Trigger data-testid="trigger" {...triggerProps}>Surface</ContextMenu.Trigger>
		{/if}
	{/if}
	<ContextMenu.Portal>
		{#if withBackdrop}
			<ContextMenu.Backdrop data-testid="backdrop" />
		{/if}
		<ContextMenu.Positioner data-testid="positioner" {...positionerProps}>
			<ContextMenu.Popup data-testid="popup" style={popupStyle}>
				{#if withItem}
					<ContextMenu.Item data-testid="item">Action</ContextMenu.Item>
				{/if}
			</ContextMenu.Popup>
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
