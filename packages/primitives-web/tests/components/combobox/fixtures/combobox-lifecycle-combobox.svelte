<!--
  The `Popup` of the manual unmount lifecycle tests: a combobox whose `open` the owner keeps
  (`open` given, or its own state that `onOpenChange` updates unless canceled). `close`, `unmount`
  and `setOpen` are exported (the `actionsRef` and the `App`s' `setOpen`).
-->
<script lang="ts">
	import type { ComboboxRootOpenChangeEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		onOpenChangeComplete,
	}: {
		open?: boolean;
		defaultOpen?: boolean;
		onOpenChange?: (open: boolean, details: ComboboxRootOpenChangeEventDetails) => void;
		onOpenChangeComplete?: (open: boolean) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let local = $state(defaultOpen);
	const open = $derived(openProp ?? local);
	let root: { close(): void; unmount(): void } | undefined = $state();

	export function close() {
		root?.close();
	}
	export function unmount() {
		root?.unmount();
	}
	export function setOpen(next: boolean) {
		local = next;
	}
</script>

<Combobox.Root
	bind:this={root}
	bind:open={() => open, () => {}}
	onOpenChange={(next, details) => {
		onOpenChange?.(next, details);
		if (!details.isCanceled) {
			local = next;
		}
	}}
	{onOpenChangeComplete}
>
	<Combobox.Input />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Item value="apple">Apple</Combobox.Item>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
