<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	let { open = $bindable(false), log = [] }: { open?: boolean; log?: string[] } = $props();

	$effect(() => {
		if (open) {
			open = false;
		}
	});
</script>

<Combobox.Root
	bind:open
	items={["Apple"]}
	onOpenChangeComplete={(next) => void log.push(`complete:${next}`)}
>
	<Combobox.Input id="input" width={10} />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup id="popup">
				<Combobox.List
					><Combobox.Item value="Apple"><text>Apple</text></Combobox.Item></Combobox.List
				>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
