<!--
  A combobox whose app closes it from an `$effect` as soon as it is open: on mount (`open` starts
  true), or right after a press on the trigger opens it. The tree can't run an effect of the app's.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		open: initialOpen = false,
		onOpenChangeComplete,
	}: {
		/** Whether the app's open state starts true. */
		open?: boolean;
		onOpenChangeComplete?: (open: boolean) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(initialOpen);

	// The app closes the combobox whenever it is open, before the update that opened it paints (the
	// original's layout effect: it runs after the DOM updates, as `$effect` does).
	$effect(() => {
		if (open) {
			open = false;
		}
	});
</script>

<Combobox.Root bind:open {onOpenChangeComplete}>
	<Combobox.Input />
	<Combobox.Trigger data-testid="trigger">Open</Combobox.Trigger>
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
