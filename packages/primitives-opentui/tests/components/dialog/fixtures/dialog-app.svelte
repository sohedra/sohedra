<script lang="ts">
	import {
		Button,
		Dialog,
		type DialogBackdropProps,
		type DialogCloseProps,
		type DialogPopupProps,
		type DialogRootActions,
		type DialogRootProps,
		type DialogTriggerProps,
		type DialogViewportProps,
		Input,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		root = {},
		trigger = {},
		portal = {},
		backdrop = {},
		viewport = {},
		frame = false,
		popup = {},
		field = true,
		controls = true,
		triggerLast = false,
		close: closeProps = {},
		mounted = true,
	}: {
		log?: string[];
		/** Whether the dialog is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the dialog writes to `open`. */
		keepsOpen?: boolean;
		root?: Partial<DialogRootProps>;
		trigger?: Partial<DialogTriggerProps>;
		portal?: { keepMounted?: boolean };
		/** `false` for none. */
		backdrop?: Partial<DialogBackdropProps> | false;
		/** `false` for none: the popup's own props place it then. */
		viewport?: Partial<DialogViewportProps> | false;
		/** Whether the popup is in a box of the app's own, without a viewport. */
		frame?: boolean;
		popup?: Partial<DialogPopupProps>;
		/** Whether the text field is in the popup. */
		field?: boolean;
		/** Whether anything in the popup takes focus. */
		controls?: boolean;
		/** Whether the trigger comes after the popup in the app. */
		triggerLast?: boolean;
		close?: Partial<DialogCloseProps>;
		mounted?: boolean;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	let actions: DialogRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);

	const bound = {
		get: () => open,
		set: (next: boolean | undefined) => {
			if (!keepsOpen) {
				open = next;
			}
		},
	};
</script>

{#snippet opener()}
	<Dialog.Trigger id="trigger" border borderStyle="rounded" {...trigger}>
		{#snippet children({ state })}<text>Rename {state.open ? "▲" : "▼"}</text>{/snippet}
	</Dialog.Trigger>
{/snippet}

{#snippet panel()}
	<Dialog.Popup id="popup" border borderStyle="rounded" {...popup}>
		<Dialog.Title id="title"><text>Rename the file</text></Dialog.Title>
		<Dialog.Description><text>It keeps its place.</text></Dialog.Description>
		{#if controls}
			{#if field}<Input id="name" width={12} />{/if}
			<Button id="save" onPress={() => void log.push("save")}><text>Save</text></Button>
			<Dialog.Close id="cancel" {...closeProps}><text>Cancel</text></Dialog.Close>
		{/if}
	</Dialog.Popup>
{/snippet}

<box
	id="page"
	width="100%"
	height="100%"
	alignItems="flex-start"
	onMouseDown={({ target, currentTarget }) => {
		if (target === currentTarget) {
			log.push("page");
		}
	}}
>
	<Button id="before" onPress={() => void log.push("before")}><text>Before</text></Button>
	{#if mounted}
		<Dialog.Root
			bind:this={actions}
			bind:open={bound.get, bound.set}
			{...root}
			onOpenChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				root.onOpenChange?.(next, details);
			}}
		>
			{#if !triggerLast}{@render opener()}{/if}
			<Dialog.Portal id="portal" {...portal}>
				{#if backdrop}<Dialog.Backdrop id="backdrop" {...backdrop} />{/if}
				{#if viewport}
					<Dialog.Viewport id="viewport" alignItems="center" justifyContent="center" {...viewport}>
						{@render panel()}
					</Dialog.Viewport>
				{:else if frame}
					<box border>{@render panel()}</box>
				{:else}
					{@render panel()}
				{/if}
			</Dialog.Portal>
			{#if triggerLast}{@render opener()}{/if}
		</Dialog.Root>
	{/if}
	<Button id="after" marginTop={9} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
