<!--
  The canonical AlertDialog: a Root, its trigger, and Portal > (Backdrop) > (Viewport) > Popup with
  a Title, a Description and a Close, each part with its own props object. `open` is bindable and
  the way to set it.
-->
<script lang="ts">
	import type {
		AlertDialogBackdropProps,
		AlertDialogPopupProps,
		AlertDialogPortalProps,
		AlertDialogRootActions,
		AlertDialogRootProps,
		AlertDialogTriggerProps,
		AlertDialogViewportProps,
	} from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		backdropProps,
		viewportProps,
		title = "Title",
		description = "Description",
		close = "Close",
		outsideButton = "Outside",
	}: {
		open?: boolean;
		rootProps?: Partial<AlertDialogRootProps>;
		triggerProps?: Partial<AlertDialogTriggerProps>;
		portalProps?: Partial<AlertDialogPortalProps>;
		popupProps?: Partial<AlertDialogPopupProps> & Record<`data-${string}`, unknown>;
		backdropProps?: Partial<AlertDialogBackdropProps> & Record<`data-${string}`, unknown>;
		viewportProps?: Partial<AlertDialogViewportProps> & Record<`data-${string}`, unknown>;
		title?: string;
		description?: string;
		close?: string;
		outsideButton?: string;
	} = $props();

	let root: AlertDialogRootActions | undefined = $state();

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = {
		close: () => root?.close(),
		unmount: () => root?.unmount(),
	};
</script>

{#snippet popup()}
	<AlertDialog.Popup data-testid="popup" {...popupProps}>
		<AlertDialog.Title>{title}</AlertDialog.Title>
		<AlertDialog.Description>{description}</AlertDialog.Description>
		<AlertDialog.Close>{close}</AlertDialog.Close>
	</AlertDialog.Popup>
{/snippet}

<button type="button" style="width: 80px; height: 32px">{outsideButton}</button>
<AlertDialog.Root bind:this={root} bind:open {...rootProps}>
	<AlertDialog.Trigger style="width: 80px; height: 32px" {...triggerProps}>
		Open
	</AlertDialog.Trigger>
	<AlertDialog.Portal {...portalProps}>
		{#if backdropProps}<AlertDialog.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
		{#if viewportProps}
			<AlertDialog.Viewport data-testid="viewport" {...viewportProps}>
				{@render popup()}
			</AlertDialog.Viewport>
		{:else}
			{@render popup()}
		{/if}
	</AlertDialog.Portal>
</AlertDialog.Root>
