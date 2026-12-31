<!--
  A menu whose item opens a dialog: one the app opens on the item's click, or the Dialog.Trigger the
  item renders (`detached`). The dialog holds (`content`) a Close button, an autofocused input,
  text, or a popover whose Dialog.Close closes everything. The demo has no dialog.
-->
<script lang="ts">
	import type { DialogTriggerProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import type { RenderProps } from "#lib/foundation/kernel/index.js";

	let {
		detached = false,
		keepMounted = false,
		preventTriggerFocus = false,
		itemText = "Open dialog",
		content = "close",
		popoverKeepMounted = false,
		popoverOpenOnHover = false,
	}: {
		detached?: boolean;
		/** Keeps the menu's Portal mounted while closed. */
		keepMounted?: boolean;
		/** The menu trigger's mousedown is prevented, so pressing it doesn't focus it. */
		preventTriggerFocus?: boolean;
		itemText?: string;
		content?: "close" | "input" | "text" | "popover";
		popoverKeepMounted?: boolean;
		popoverOpenOnHover?: boolean;
	} = $props();

	const dialogHandle = Dialog.createHandle();
	let open = $state(false);

	// The item's props with the handle, typed in one step: spread inline next to `handle`, the
	// props' type is too complex for TypeScript to check.
	const triggerProps = (props: RenderProps) =>
		({ ...props, handle: dialogHandle }) as unknown as DialogTriggerProps;
</script>

<Menu.Root>
	<Menu.Trigger
		data-testid="source-trigger"
		onmousedown={preventTriggerFocus ? (event: MouseEvent) => event.preventDefault() : undefined}
	>
		Open menu
	</Menu.Trigger>
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			<Menu.Popup>
				{#if detached}
					<Menu.Item nativeButton>
						{#snippet render({ props, children })}
							<Dialog.Trigger {...triggerProps(props)}>{@render children?.()}</Dialog.Trigger>
						{/snippet}
						{itemText}
					</Menu.Item>
				{:else}
					<Menu.Item onclick={() => (open = true)}>{itemText}</Menu.Item>
				{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>

{#snippet dialogContent()}
	<Dialog.Portal>
		<!-- Positioned, as an app's dialog is, so it paints over the modal dialog's internal backdrop. -->
		<Dialog.Popup style="position: relative">
			{#if content === "close"}
				<Dialog.Close>Close</Dialog.Close>
			{:else if content === "input"}
				<!-- svelte-ignore a11y_autofocus -->
				<input aria-label="Name" autofocus />
			{:else if content === "text"}
				Dialog content
			{:else}
				<Popover.Root>
					<Popover.Trigger openOnHover={popoverOpenOnHover} delay={0}>Open popover</Popover.Trigger>
					<Popover.Portal keepMounted={popoverKeepMounted}>
						<Popover.Positioner>
							<Popover.Popup data-testid="popover">
								<Dialog.Close>Close all</Dialog.Close>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
{/snippet}

{#if detached}
	<Dialog.Root handle={dialogHandle}>{@render dialogContent()}</Dialog.Root>
{:else}
	<Dialog.Root bind:open>{@render dialogContent()}</Dialog.Root>
{/if}
