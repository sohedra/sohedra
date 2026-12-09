<!-- The "nested popups" trees: a menu item that is also a dialog's trigger (`render={<Dialog.Trigger />}` is a `render` snippet rendering the trigger with the item's props). -->
<script lang="ts">
	import type { AlertDialogTriggerProps } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import type { DialogTriggerProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let { kind }: { kind: "dialog" | "alert-dialog" | "dialog-div" } = $props();

	// The item's element props, typed as the trigger's (upstream merges them onto the element).
	const asDialogTrigger = (props: unknown) => props as DialogTriggerProps;
	const asAlertDialogTrigger = (props: unknown) => props as AlertDialogTriggerProps;
</script>

<Menu.Root>
	<Menu.Trigger data-testid="menu-trigger">Open Menu</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="menu-popup">
				<Menu.Item>Item 1</Menu.Item>
				{#if kind === "dialog"}
					<Dialog.Root>
						<Menu.Item closeOnClick={false} nativeButton data-testid="dialog-trigger">
							{#snippet render({ props, children })}
								<Dialog.Trigger {...asDialogTrigger(props)}>{@render children?.()}</Dialog.Trigger>
							{/snippet}
							Open Dialog
						</Menu.Item>
						<Dialog.Portal>
							<Dialog.Popup data-testid="dialog-popup">
								<button type="button" data-testid="dialog-button">Dialog Button</button>
							</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				{:else if kind === "alert-dialog"}
					<AlertDialog.Root>
						<Menu.Item closeOnClick={false} nativeButton data-testid="alert-dialog-trigger">
							{#snippet render({ props, children })}
								<AlertDialog.Trigger {...asAlertDialogTrigger(props)}
									>{@render children?.()}</AlertDialog.Trigger
								>
							{/snippet}
							Open Alert Dialog
						</Menu.Item>
						<AlertDialog.Portal>
							<AlertDialog.Backdrop data-testid="alert-dialog-backdrop" />
							<AlertDialog.Popup data-testid="alert-dialog-popup">
								<AlertDialog.Close data-testid="alert-dialog-close">Close</AlertDialog.Close>
							</AlertDialog.Popup>
						</AlertDialog.Portal>
					</AlertDialog.Root>
				{:else}
					<Dialog.Root>
						<Menu.Item closeOnClick={false} data-testid="dialog-trigger">
							{#snippet render({ props, children })}
								<Dialog.Trigger {...asDialogTrigger(props)} nativeButton={false}>
									{#snippet render({ props: triggerProps })}
										<div {...triggerProps}>{@render children?.()}</div>
									{/snippet}
								</Dialog.Trigger>
							{/snippet}
							Open Dialog
						</Menu.Item>
						<Dialog.Portal>
							<Dialog.Popup data-testid="dialog-popup">
								<Dialog.Close data-testid="dialog-close">Close</Dialog.Close>
							</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				{/if}
				<Menu.Item>Item 2</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
