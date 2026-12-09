<!--
  A dialog inside a menu's popup, its (first) trigger a menu item that renders the Dialog.Trigger
  and doesn't close the menu; `variant` places the trigger in the Root, detached with a handle, or
  adds a second detached trigger, as Dialog's variants fixture does (it has no trigger wrapper).
-->
<script lang="ts">
	import type { DialogTriggerProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type { RenderProps } from "#lib/foundation/kernel/index.js";

	let { variant = "contained" }: { variant?: "contained" | "detached" | "multiple" } = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "contained" ? undefined : Dialog.createHandle();

	// The item's props with the handle, typed in one step: spread inline next to `handle`, the
	// props' type is too complex for TypeScript to check.
	const triggerProps = (props: RenderProps) =>
		({ ...props, handle }) as unknown as DialogTriggerProps;
</script>

{#snippet wrappedTrigger()}
	<Menu.Item closeOnClick={false} nativeButton>
		{#snippet render({ props })}
			<Dialog.Trigger data-testid="trigger" {...triggerProps(props)}>Open dialog</Dialog.Trigger>
		{/snippet}
	</Menu.Item>
{/snippet}

<Menu.Root>
	<Menu.Trigger>Open menu</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#if variant !== "contained"}
					{@render wrappedTrigger()}
					{#if variant === "multiple"}
						<Dialog.Trigger data-testid="trigger-2" {handle}>Open another</Dialog.Trigger>
					{/if}
				{/if}
				<Dialog.Root {handle}>
					{#if variant === "contained"}{@render wrappedTrigger()}{/if}
					<Dialog.Portal>
						<Dialog.Popup data-testid="dialog-popup" style="position: fixed; z-index: 10">
							<p>Dialog content</p>
							<Dialog.Close>Close</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
