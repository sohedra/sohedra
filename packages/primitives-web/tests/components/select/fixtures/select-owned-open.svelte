<!--
  A select whose `open` the app applies in `onOpenChange`, at once or a microtask later
  (`deferUpdate`): the demo's two-way binding can't apply it late.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type {
		SelectRootActions,
		SelectRootOpenChangeEventDetails,
	} from "#lib/components/select/select-types.js";

	let {
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		onOpenChangeComplete,
		deferUpdate = false,
	}: {
		/** The open state the app gives, over its own. */
		open?: boolean;
		/** The app's own open state at first. */
		defaultOpen?: boolean;
		onOpenChange?: (open: boolean, details: SelectRootOpenChangeEventDetails) => void;
		onOpenChangeComplete?: (open: boolean) => void;
		/** Applies the app's update in a microtask, after `onOpenChange` returns. */
		deferUpdate?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	let local = $state(defaultOpen);
	const open = $derived(openProp ?? local);
	let root: SelectRootActions | undefined = $state();

	/** Select.Root's `close()` action. */
	export function close(): void {
		root?.close();
	}

	/** Select.Root's `unmount()` action. */
	export function unmount(): void {
		root?.unmount();
	}

	/** Sets the app's own open state, as its other code would. */
	export function setOpen(next: boolean): void {
		local = next;
	}
</script>

<Select.Root
	bind:this={root}
	bind:open={() => open, () => {}}
	onOpenChange={(next, details) => {
		onOpenChange?.(next, details);
		if (details.isCanceled) {
			return;
		}
		if (deferUpdate) {
			queueMicrotask(() => {
				local = next;
			});
		} else {
			local = next;
		}
	}}
	{onOpenChangeComplete}
>
	<Select.Trigger>Fruit</Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="apple">Apple</Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
