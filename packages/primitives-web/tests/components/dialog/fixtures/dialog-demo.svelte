<!--
  The canonical Dialog: a Root, its trigger, and Portal > (Backdrop) > (Viewport) > Popup, each
  part with its own props object. `open` is bindable and the way to set it.
-->
<script lang="ts">
	import type {
		DialogBackdropProps,
		DialogDescriptionProps,
		DialogPopupProps,
		DialogPortalProps,
		DialogRootActions,
		DialogRootProps,
		DialogTitleProps,
		DialogTriggerProps,
		DialogViewportProps,
	} from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		backdropProps,
		viewportProps,
		titleProps = {},
		descriptionProps = {},
		title = "Title",
		description = "Description",
		close = "Close",
		outsideButton = "Outside",
	}: {
		open?: boolean;
		rootProps?: Partial<DialogRootProps>;
		triggerProps?: Partial<DialogTriggerProps>;
		portalProps?: Partial<DialogPortalProps>;
		popupProps?: Partial<DialogPopupProps> & Record<`data-${string}`, unknown>;
		backdropProps?: Partial<DialogBackdropProps> & Record<`data-${string}`, unknown>;
		viewportProps?: Partial<DialogViewportProps> & Record<`data-${string}`, unknown>;
		titleProps?: Partial<DialogTitleProps>;
		descriptionProps?: Partial<DialogDescriptionProps>;
		title?: string;
		description?: string;
		close?: string;
		outsideButton?: string;
	} = $props();

	let root: DialogRootActions | undefined = $state();

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = {
		close: () => root?.close(),
		unmount: () => root?.unmount(),
	};
</script>

{#snippet popup()}
	<Dialog.Popup data-testid="popup" {...popupProps}>
		<Dialog.Title {...titleProps}>{title}</Dialog.Title>
		<Dialog.Description {...descriptionProps}>{description}</Dialog.Description>
		<Dialog.Close>{close}</Dialog.Close>
	</Dialog.Popup>
{/snippet}

<button type="button" style="width: 80px; height: 32px">{outsideButton}</button>
<Dialog.Root bind:this={root} bind:open {...rootProps}>
	<Dialog.Trigger style="width: 80px; height: 32px" {...triggerProps}>Open</Dialog.Trigger>
	<Dialog.Portal {...portalProps}>
		{#if backdropProps}<Dialog.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
		{#if viewportProps}
			<Dialog.Viewport data-testid="viewport" {...viewportProps}>{@render popup()}</Dialog.Viewport>
		{:else}
			{@render popup()}
		{/if}
	</Dialog.Portal>
</Dialog.Root>
