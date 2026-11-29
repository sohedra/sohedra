<!--
  The canonical Tooltip: a Root, its trigger, and Portal > Positioner > Popup, each part with its
  own props object. `open` is bindable and the way to set it: a spread `rootProps.open` doesn't
  override the binding.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipPopupProps,
		TooltipPortalProps,
		TooltipPositionerProps,
		TooltipRootProps,
		TooltipTriggerProps,
	} from "#lib/components/tooltip/tooltip-types.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		positionerProps = {},
		popupProps = {},
		trigger = "Toggle",
		content = "Content",
	}: {
		open?: boolean;
		rootProps?: Partial<TooltipRootProps>;
		triggerProps?: Partial<TooltipTriggerProps> & Record<`data-${string}`, unknown>;
		portalProps?: Partial<TooltipPortalProps>;
		positionerProps?: Partial<TooltipPositionerProps>;
		popupProps?: Partial<TooltipPopupProps> & Record<`data-${string}`, unknown>;
		trigger?: string;
		content?: string;
	} = $props();
</script>

<Tooltip.Root bind:open {...rootProps}>
	<Tooltip.Trigger {...triggerProps}>{trigger}</Tooltip.Trigger>
	<Tooltip.Portal {...portalProps}>
		<Tooltip.Positioner data-testid="positioner" {...positionerProps}>
			<Tooltip.Popup data-testid="popup" {...popupProps}>{content}</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
