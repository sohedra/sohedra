<!--
  A Popover whose app owns `open` through a function binding (refusing a close with `refuseClose`),
  and whose popup content calls the Root's `unmount()` from an attachment once it is closed: the
  demo can't run code inside its popup.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import type {
		PopoverRootActions,
		PopoverRootProps,
	} from "#lib/components/popover/popover-types.js";

	let {
		initialOpen = false,
		refuseClose = false,
		rootProps = {},
	}: {
		initialOpen?: boolean;
		refuseClose?: boolean;
		rootProps?: Partial<PopoverRootProps>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(initialOpen);
	let root: PopoverRootActions | undefined = $state();

	/** Sets `open` as the app does on its own. */
	export function setOpen(next: boolean): void {
		open = next;
	}

	/** The Root's `close()` and `unmount()`. */
	export const rootActions = {
		close: () => root?.close(),
		unmount: () => root?.unmount(),
	};
</script>

<Popover.Root
	bind:this={root}
	bind:open={
		() => open,
		(next: boolean) => {
			if (next || !refuseClose) {
				open = next;
			}
		}
	}
	{...rootProps}
>
	<Popover.Trigger>Trigger</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popup">
				<span
					{@attach () => {
						if (!open) {
							root?.unmount();
						}
					}}
				>
					Content
				</span>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
