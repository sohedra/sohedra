<!-- A dialog with another and a popover inside it, over a page with a button, and what happened. -->
<script lang="ts">
	import {
		Button,
		Dialog,
		type DialogBackdropProps,
		type DialogRootProps,
		Popover,
	} from "../../../../src/index.js";

	let {
		log = [],
		backdrop,
		viewport = true,
		cannotClose = false,
		inner = {},
		keepMounted = false,
		...root
	}: {
		log?: string[];
		/** The outer Backdrop's props, or `false` for none. */
		backdrop?: DialogBackdropProps | false;
		viewport?: boolean;
		cannotClose?: boolean;
		inner?: { forceRender?: boolean };
		keepMounted?: boolean;
	} & DialogRootProps = $props();

	const heard = (name: string): DialogRootProps["onOpenChange"] => {
		return (open, { reason }) => void log.push(`${name}:${open}:${reason}`);
	};
</script>

{#snippet popup()}
	<Dialog.Popup data-testid="popup">
		<Dialog.Title data-testid="title"><text>Delete the file?</text></Dialog.Title>
		<Dialog.Description><text>It is gone for good.</text></Dialog.Description>
		<Dialog.Root onOpenChange={heard("inner")}>
			<Dialog.Trigger data-testid="inner-trigger"><text>More</text></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Backdrop data-testid="inner-backdrop" {...inner} />
				<Dialog.Popup data-testid="inner-popup">
					<Dialog.Close data-testid="inner-close"><text>Back</text></Dialog.Close>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
		<Popover.Root onOpenChange={(open, { reason }) => void log.push(`popover:${open}:${reason}`)}>
			<Popover.Trigger data-testid="popover-trigger"><text>Why</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup data-testid="popover"><text>Because</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
		<Dialog.Close data-testid="close" disabled={cannotClose}><text>Delete</text></Dialog.Close>
	</Dialog.Popup>
{/snippet}

<Dialog.Root onOpenChange={heard("outer")} {...root}>
	<Dialog.Trigger data-testid="trigger"><text>Delete</text></Dialog.Trigger>
	<Dialog.Portal {keepMounted}>
		{#if backdrop !== false}<Dialog.Backdrop data-testid="backdrop" {...backdrop} />{/if}
		{#if viewport}
			<Dialog.Viewport data-testid="viewport">{@render popup()}</Dialog.Viewport>
		{:else}
			{@render popup()}
		{/if}
	</Dialog.Portal>
</Dialog.Root>
<Button data-testid="page" ontap={() => void log.push("page")}><text>Page</text></Button>
