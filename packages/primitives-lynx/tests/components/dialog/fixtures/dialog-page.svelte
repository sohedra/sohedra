<script lang="ts" module>
	/** What the app's other code reaches. */
	export interface DialogPageApi {
		root?: DialogRootActions;
		trigger?: LynxElement | null;
		close?: LynxElement | null;
		name?: LynxElement | null;
		save?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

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
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		hasBackdrop = true,
		hasViewport = true,
		keepMounted = false,
		appliesOpen = true,
		trigger = {},
		backdrop = {},
		viewport = {},
		popup = {},
		close = {},
		open = $bindable(),
		onOpenChange,
		onOpenChangeComplete,
		...root
	}: {
		log?: string[];
		api?: DialogPageApi;
		hasBackdrop?: boolean;
		hasViewport?: boolean;
		keepMounted?: boolean;
		/** Whether the app takes over what the dialog asks of its `open`. */
		appliesOpen?: boolean;
		trigger?: DialogTriggerProps;
		backdrop?: DialogBackdropProps;
		viewport?: DialogViewportProps;
		popup?: DialogPopupProps;
		close?: DialogCloseProps;
	} & DialogRootProps = $props();

	let actions: DialogRootActions | undefined = $state();
	let triggerElement: LynxElement | null = $state.raw(null);
	let closeElement: LynxElement | null = $state.raw(null);
	let name: LynxElement | null = $state.raw(null);
	let save: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.trigger = triggerElement;
		api.close = closeElement;
		api.name = name;
		api.save = save;
	});
</script>

{#snippet content()}
	<Dialog.Popup class="popup" data-testid="popup" {...popup}>
		<Dialog.Title class="title" data-testid="title"><text>Rename the file</text></Dialog.Title>
		<Dialog.Description data-testid="description">
			<text>Others see it too.</text>
		</Dialog.Description>
		<Input class="input" data-testid="name" bind:ref={name} />
		<Button data-testid="apply" ontap={() => void log.push("apply")}><text>Apply</text></Button>
		<Dialog.Close class="close" data-testid="close" bind:ref={closeElement} {...close}>
			<text>Done</text>
		</Dialog.Close>
	</Dialog.Popup>
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<Dialog.Root
		bind:this={actions}
		bind:open={
			() => open,
			(next) => {
				if (appliesOpen) {
					open = next;
				}
			}
		}
		onOpenChange={(open, details) => {
			log.push(`${open ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(open, details);
		}}
		onOpenChangeComplete={(open) => {
			log.push(open ? "opened" : "closed");
			onOpenChangeComplete?.(open);
		}}
		{...root}
	>
		<Dialog.Trigger class="trigger" data-testid="trigger" bind:ref={triggerElement} {...trigger}>
			<text>Rename</text>
		</Dialog.Trigger>
		<Dialog.Portal data-testid="portal" {keepMounted}>
			{#if hasBackdrop}
				<Dialog.Backdrop class="backdrop" data-testid="backdrop" {...backdrop} />
			{/if}
			{#if hasViewport}
				<Dialog.Viewport class="viewport" data-testid="viewport" {...viewport}>
					{@render content()}
				</Dialog.Viewport>
			{:else}
				{@render content()}
			{/if}
		</Dialog.Portal>
	</Dialog.Root>
	<Button class="save" data-testid="save" bind:ref={save} ontap={() => void log.push("save")}>
		<text>Save</text>
	</Button>
	<Input class="input" data-testid="note" />
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
			padding: 24px;
		}
		.trigger,
		.save,
		.close {
			height: 48px;
			padding: 0 16px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.trigger.ui-popup-open {
			background-color: #e4e7eb;
		}
		.trigger.ui-disabled,
		.close.ui-disabled {
			opacity: 0.4;
		}
		.backdrop {
			background-color: rgba(0, 0, 0, 0.4);
			transition: opacity 150ms;
		}
		.viewport {
			display: flex;
			align-items: center;
			justify-content: center;
		}
		.popup {
			width: 320px;
			padding: 24px;
			border-radius: 16px;
			background-color: white;
			transition: opacity 150ms;
		}
		.popup.ui-starting-style,
		.popup.ui-ending-style,
		.backdrop.ui-starting-style,
		.backdrop.ui-ending-style {
			opacity: 0;
		}
		.input {
			height: 44px;
		}
	}
</style>
