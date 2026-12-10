<!--
  The canonical Tooltip: Root, trigger, Portal > Positioner > Popup, a props object per part;
  `variant` puts the trigger outside on a handle ("detached") or adds one ("multiple"); bindable
  `open`; `viewportProps`, `arrowProps` add those parts; `close()`, `unmount()`.
-->
<script lang="ts">
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type {
		TooltipArrowProps,
		TooltipPopupProps,
		TooltipPortalProps,
		TooltipPositionerProps,
		TooltipRootActions,
		TooltipRootProps,
		TooltipTriggerProps,
		TooltipViewportProps,
	} from "#lib/components/tooltip/tooltip-types.js";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		positionerProps = {},
		popupProps = {},
		arrowProps,
		viewportProps,
		trigger = "Toggle",
		content = "Content",
		showTrigger = true,
	}: {
		variant?: "contained" | "detached" | "multiple";
		open?: boolean;
		rootProps?: Partial<TooltipRootProps>;
		triggerProps?: Partial<TooltipTriggerProps> & Record<`data-${string}`, unknown>;
		portalProps?: Partial<TooltipPortalProps>;
		positionerProps?: Partial<TooltipPositionerProps>;
		popupProps?: Partial<TooltipPopupProps> & Record<`data-${string}`, unknown>;
		arrowProps?: Partial<TooltipArrowProps> & Record<`data-${string}`, unknown>;
		viewportProps?: Partial<TooltipViewportProps> & Record<`data-${string}`, unknown>;
		trigger?: string;
		content?: string;
		showTrigger?: boolean;
	} = $props();

	// The handle is made once; a detached tooltip keeps it across prop changes.
	// svelte-ignore state_referenced_locally
	const handle = variant === "contained" ? undefined : Tooltip.createHandle();
	let actions: TooltipRootActions | undefined = $state();

	/** Closes the tooltip through the Root's action. */
	export function close(): void {
		actions?.close();
	}

	/** Ends the closing phase through the Root's action. */
	export function unmount(): void {
		actions?.unmount();
	}

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = { close, unmount };
</script>

{#snippet triggers()}
	{#if showTrigger}
		<Tooltip.Trigger data-testid="trigger" {handle} {...triggerProps}>{trigger}</Tooltip.Trigger>
		{#if variant === "multiple"}
			<Tooltip.Trigger data-testid="trigger-2" {handle}>Toggle another</Tooltip.Trigger>
		{/if}
	{/if}
{/snippet}

{#if variant !== "contained"}{@render triggers()}{/if}
<Tooltip.Root bind:this={actions} bind:open {handle} {...rootProps}>
	{#if variant === "contained"}{@render triggers()}{/if}
	<Tooltip.Portal {...portalProps}>
		<Tooltip.Positioner data-testid="positioner" {...positionerProps}>
			<Tooltip.Popup data-testid="popup" {...popupProps}>
				{#if viewportProps}
					<Tooltip.Viewport {...viewportProps}>{content}</Tooltip.Viewport>
				{:else}
					{content}
				{/if}
				{#if arrowProps}<Tooltip.Arrow data-testid="arrow" {...arrowProps} />{/if}
			</Tooltip.Popup>
		</Tooltip.Positioner>
	</Tooltip.Portal>
</Tooltip.Root>
