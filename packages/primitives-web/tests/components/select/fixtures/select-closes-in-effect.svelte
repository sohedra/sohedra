<!--
  A select whose app closes it from an `$effect` as soon as it is open: on mount (`open` starts
  true), or right after a press opens it. The demo's bindings can't run an effect of the app's.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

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

	// The app closes the select whenever it is open, in the update that opened it.
	$effect(() => {
		if (open) {
			open = false;
		}
	});
</script>

<Select.Root bind:open {onOpenChangeComplete}>
	<Select.Trigger>Fruit</Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Item value="apple">Apple</Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
