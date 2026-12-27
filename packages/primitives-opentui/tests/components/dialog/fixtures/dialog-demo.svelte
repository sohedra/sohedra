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
		isTriggerLast = false,
		...root
	}: {
		log?: string[];
		/** The outer Backdrop's props, or `false` for none. */
		backdrop?: DialogBackdropProps | false;
		viewport?: boolean;
		cannotClose?: boolean;
		inner?: { forceRender?: boolean };
		keepMounted?: boolean;
		isTriggerLast?: boolean;
	} & DialogRootProps = $props();

	const heard = (name: string): DialogRootProps["onOpenChange"] => {
		return (open, { reason }) => void log.push(`${name}:${open}:${reason}`);
	};
</script>

{#snippet trigger()}<Dialog.Trigger id="trigger"><text>Delete</text></Dialog.Trigger>{/snippet}

{#snippet popup()}
	<Dialog.Popup id="popup">
		<Dialog.Title id="title"><text>Delete the file?</text></Dialog.Title>
		<Dialog.Description><text>It is gone for good.</text></Dialog.Description>
		<Dialog.Root onOpenChange={heard("inner")}>
			<Dialog.Trigger id="inner-trigger"><text>More</text></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Backdrop id="inner-backdrop" {...inner} />
				<Dialog.Popup id="inner-popup" position="absolute" left={30} top={1}>
					<Dialog.Close id="inner-close"><text>Back</text></Dialog.Close>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
		<Popover.Root onOpenChange={(open, { reason }) => void log.push(`popover:${open}:${reason}`)}>
			<Popover.Trigger id="popover-trigger"><text>Why</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="right" collisionPadding={0}>
					<Popover.Popup id="popover"><text>Because</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
		<Dialog.Close id="close" disabled={cannotClose}><text>Delete</text></Dialog.Close>
	</Dialog.Popup>
{/snippet}

<Dialog.Root onOpenChange={heard("outer")} {...root}>
	{#if !isTriggerLast}{@render trigger()}{/if}
	<Dialog.Portal {keepMounted}>
		{#if backdrop !== false}<Dialog.Backdrop id="backdrop" {...backdrop} />{/if}
		{#if viewport}
			<Dialog.Viewport id="viewport" alignItems="center" justifyContent="center"
				>{@render popup()}</Dialog.Viewport
			>
		{:else}
			{@render popup()}
		{/if}
	</Dialog.Portal>
	{#if isTriggerLast}{@render trigger()}{/if}
</Dialog.Root>
<Button id="page" onPress={() => void log.push("page")}><text>Page</text></Button>
