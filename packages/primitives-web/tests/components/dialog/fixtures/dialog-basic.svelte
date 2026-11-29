<!-- A dialog with every common part: trigger, portal, backdrop, viewport, popup with a title, a description and a close button. -->
<script lang="ts">
	import type { DialogRootProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		rootProps = {},
		portalProps = {},
		popupProps = {},
		withBackdrop = false,
		withViewport = false,
		open = $bindable(),
	}: {
		rootProps?: Partial<DialogRootProps>;
		portalProps?: Record<string, unknown>;
		popupProps?: Record<string, unknown>;
		withBackdrop?: boolean;
		withViewport?: boolean;
		open?: boolean;
	} = $props();
</script>

{#snippet popup()}
	<Dialog.Popup data-testid="popup" {...popupProps}>
		<Dialog.Title>Title</Dialog.Title>
		<Dialog.Description>Description</Dialog.Description>
		<input data-testid="input" />
		<Dialog.Close data-testid="close">Close</Dialog.Close>
	</Dialog.Popup>
{/snippet}

<button data-testid="outside">Outside</button>
<Dialog.Root bind:open {...rootProps}>
	<Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
	<Dialog.Portal {...portalProps}>
		{#if withBackdrop}<Dialog.Backdrop
				data-testid="backdrop"
				style="position: fixed; inset: 0"
			/>{/if}
		{#if withViewport}
			<Dialog.Viewport data-testid="viewport">{@render popup()}</Dialog.Viewport>
		{:else}
			{@render popup()}
		{/if}
	</Dialog.Portal>
</Dialog.Root>
