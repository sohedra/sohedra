<!-- The `Popup` of Autocomplete's manual unmount lifecycle tests: an autocomplete with `openOnInputClick` whose `open` the owner keeps (`open` given, or its own state that `onOpenChange`… -->
<script lang="ts">
	import type { AutocompleteRootOpenChangeEventDetails } from "#lib/components/autocomplete/autocomplete-types.js";
	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		open: openProp,
		defaultOpen = false,
		onOpenChange,
		onOpenChangeComplete,
	}: {
		open?: boolean;
		defaultOpen?: boolean;
		onOpenChange?: (open: boolean, details: AutocompleteRootOpenChangeEventDetails) => void;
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

<Autocomplete.Root
	bind:this={root}
	openOnInputClick
	bind:open={() => open, () => {}}
	onOpenChange={(next, details) => {
		onOpenChange?.(next, details);
		if (!details.isCanceled) {
			local = next;
		}
	}}
	{onOpenChangeComplete}
>
	<Autocomplete.Input />
	<Autocomplete.Portal>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				<Autocomplete.List>
					<Autocomplete.Item value="apple">Apple</Autocomplete.Item>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>
