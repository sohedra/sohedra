<!--
  The canonical PreviewCard: Root, trigger, Portal > Positioner > Popup, a props object per part;
  `variant` puts the trigger outside on a handle ("detached") or adds one ("multiple"); bindable
  `open`; `viewportProps`, `backdropProps`, `arrowProps` add those parts; `close()`, `unmount()`.
-->
<script lang="ts">
	import { PreviewCard } from "#lib/components/preview-card/index.js";
	import type {
		PreviewCardArrowProps,
		PreviewCardBackdropProps,
		PreviewCardPopupProps,
		PreviewCardPortalProps,
		PreviewCardPositionerProps,
		PreviewCardRootActions,
		PreviewCardRootProps,
		PreviewCardTriggerProps,
		PreviewCardViewportProps,
	} from "#lib/components/preview-card/preview-card-types.js";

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
		backdropProps,
		trigger = "Toggle",
		content = "Content",
		showTrigger = true,
	}: {
		variant?: "contained" | "detached" | "multiple";
		open?: boolean;
		rootProps?: Partial<PreviewCardRootProps>;
		triggerProps?: Partial<PreviewCardTriggerProps> & Record<`data-${string}`, unknown>;
		portalProps?: Partial<PreviewCardPortalProps>;
		positionerProps?: Partial<PreviewCardPositionerProps>;
		popupProps?: Partial<PreviewCardPopupProps> & Record<`data-${string}`, unknown>;
		arrowProps?: Partial<PreviewCardArrowProps> & Record<`data-${string}`, unknown>;
		viewportProps?: Partial<PreviewCardViewportProps> & Record<`data-${string}`, unknown>;
		backdropProps?: Partial<PreviewCardBackdropProps> & Record<`data-${string}`, unknown>;
		trigger?: string;
		content?: string;
		showTrigger?: boolean;
	} = $props();

	// The handle is made once; a detached preview-card keeps it across prop changes.
	// svelte-ignore state_referenced_locally
	const handle = variant === "contained" ? undefined : PreviewCard.createHandle();
	let actions: PreviewCardRootActions | undefined = $state();

	/** Closes the preview-card through the Root's action. */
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
		<PreviewCard.Trigger data-testid="trigger" {handle} {...triggerProps}
			>{trigger}</PreviewCard.Trigger
		>
		{#if variant === "multiple"}
			<PreviewCard.Trigger data-testid="trigger-2" {handle}>Toggle another</PreviewCard.Trigger>
		{/if}
	{/if}
{/snippet}

{#if variant !== "contained"}{@render triggers()}{/if}
<PreviewCard.Root bind:this={actions} bind:open {handle} {...rootProps}>
	{#if variant === "contained"}{@render triggers()}{/if}
	<PreviewCard.Portal {...portalProps}>
		{#if backdropProps}<PreviewCard.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
		<PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
			<PreviewCard.Popup data-testid="popup" {...popupProps}>
				{#if viewportProps}
					<PreviewCard.Viewport {...viewportProps}>{content}</PreviewCard.Viewport>
				{:else}
					{content}
				{/if}
				{#if arrowProps}<PreviewCard.Arrow data-testid="arrow" {...arrowProps} />{/if}
			</PreviewCard.Popup>
		</PreviewCard.Positioner>
	</PreviewCard.Portal>
</PreviewCard.Root>
