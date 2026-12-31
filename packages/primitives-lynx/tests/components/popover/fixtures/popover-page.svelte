<script lang="ts" module>
	/** What the app's other code reaches. */
	export interface PopoverPageApi {
		root?: PopoverRootActions;
		save?: LynxElement | null;
		field?: LynxElement | null;
	}
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import {
		Button,
		DirectionProvider,
		Input,
		keepPage,
		keepScroll,
		Popover,
		type PopoverArrowProps,
		type PopoverBackdropProps,
		type PopoverCloseProps,
		type PopoverPopupProps,
		type PopoverPositionerProps,
		type PopoverRootActions,
		type PopoverRootProps,
		type PopoverTitleProps,
		type PopoverTriggerProps,
	} from "../../../../src/index.js";
	import AppButton from "./app-button.svelte";

	let {
		log = [],
		api = {},
		direction = "ltr",
		hasPopover = true,
		hasBackdrop = false,
		hasTrigger = true,
		hasField = false,
		isCopyOff = false,
		hasClose = true,
		hasNested = false,
		keepsNested = false,
		keepMounted = false,
		appliesOpen = true,
		trigger = {},
		backdrop = {},
		positioner = {},
		popup = {},
		arrow = {},
		close = {},
		title = {},
		open = $bindable(),
		onOpenChange,
		onOpenChangeComplete,
		...root
	}: {
		log?: string[];
		api?: PopoverPageApi;
		direction?: "ltr" | "rtl";
		hasPopover?: boolean;
		hasBackdrop?: boolean;
		hasTrigger?: boolean;
		/** Whether the popup starts with a text field. */
		hasField?: boolean;
		/** Whether the button that copies the link is disabled. */
		isCopyOff?: boolean;
		hasClose?: boolean;
		/** Whether the popup holds a popover of its own. */
		hasNested?: boolean;
		/** Whether the app keeps that one's popup on the page once it has closed. */
		keepsNested?: boolean;
		keepMounted?: boolean;
		/** Whether the app takes over what the popover asks of its `open`. */
		appliesOpen?: boolean;
		trigger?: PopoverTriggerProps<string>;
		backdrop?: PopoverBackdropProps;
		positioner?: PopoverPositionerProps;
		popup?: PopoverPopupProps;
		arrow?: PopoverArrowProps;
		close?: PopoverCloseProps;
		title?: PopoverTitleProps;
	} & PopoverRootProps<string> = $props();

	let actions: PopoverRootActions | undefined = $state();
	let save: LynxElement | null = $state.raw(null);
	let field: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.save = save;
		api.field = field;
	});
</script>

<DirectionProvider {direction}>
	<scroll-view
		data-testid="page"
		class="page"
		scroll-orientation="vertical"
		onlayoutchange={keepPage}
		onscroll={keepScroll}
	>
		{#if hasPopover}
			<Popover.Root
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
				{#snippet children({ payload })}
					{#if hasTrigger}
						<Popover.Trigger class="button" data-testid="trigger" payload="report.pdf" {...trigger}>
							<text>Share</text>
						</Popover.Trigger>
					{/if}
					<Popover.Portal data-testid="portal" {keepMounted}>
						{#if hasBackdrop}
							<Popover.Backdrop class="backdrop" data-testid="backdrop" {...backdrop} />
						{/if}
						<Popover.Positioner data-testid="positioner" {...positioner}>
							<Popover.Popup class="popup" data-testid="popup" {...popup}>
								<Popover.Arrow class="arrow" data-testid="arrow" {...arrow} />
								<Popover.Title data-testid="title" {...title}>
									<text class="title">Share {payload ?? "nothing"}</text>
								</Popover.Title>
								<Popover.Description data-testid="description">
									<text>Anyone with the link can read it.</text>
								</Popover.Description>
								{#if hasField}
									<Input class="field" data-testid="field" placeholder="Email" bind:ref={field} />
								{/if}
								<AppButton
									data-testid="copy"
									disabled={isCopyOff}
									ontap={() => void log.push("copy")}
								>
									Copy link
								</AppButton>
								{#if hasNested}
									<Popover.Root
										onOpenChange={(open, details) => {
											log.push(`help ${open}`);
											if (keepsNested) {
												details.preventUnmountOnClose();
											}
										}}
									>
										<Popover.Trigger data-testid="help-trigger"><text>?</text></Popover.Trigger>
										<Popover.Portal>
											<Popover.Backdrop data-testid="help-backdrop" />
											<Popover.Positioner side="right">
												<Popover.Popup data-testid="help">
													<text data-testid="help-text">They need no account.</text>
												</Popover.Popup>
											</Popover.Positioner>
										</Popover.Portal>
									</Popover.Root>
								{/if}
								{#if hasClose}
									<Popover.Close class="button" data-testid="done" {...close}>
										<text>Done</text>
									</Popover.Close>
								{/if}
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				{/snippet}
			</Popover.Root>
		{/if}
		<Button class="button" data-testid="save" bind:ref={save} ontap={() => void log.push("save")}>
			<text>Save</text>
		</Button>
		<Input class="field" data-testid="note" />
	</scroll-view>
</DirectionProvider>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
			padding: 24px;
		}
		.button {
			height: 48px;
			padding: 0 16px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.button.ui-popup-open {
			background-color: #e4e7eb;
		}
		.button.ui-disabled {
			opacity: 0.4;
		}
		.backdrop {
			background-color: rgba(0, 0, 0, 0.3);
			transition: opacity 150ms;
		}
		.popup {
			min-width: 240px;
			padding: 16px;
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
		.title {
			font-size: 18px;
		}
		.arrow {
			width: 12px;
			height: 12px;
			background-color: white;
			transform: rotate(45deg);
		}
		.field {
			height: 44px;
			border: 1px solid #ced4da;
		}
	}
</style>
