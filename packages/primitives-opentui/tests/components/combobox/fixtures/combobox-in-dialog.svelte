<!-- A combobox with a value in an open dialog, and what happened. -->
<script lang="ts">
	import { Combobox, Dialog } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Dialog.Root
	defaultOpen
	onOpenChange={(open, { reason }) => void log.push(`dialog:${open}:${reason}`)}
>
	<Dialog.Portal>
		<Dialog.Popup>
			<Combobox.Root
				items={["Ankara", "Berlin"]}
				defaultValue="Berlin"
				onValueChange={(value) => void log.push(`${value}`)}
			>
				<Combobox.Input id="input" width={10} />
			</Combobox.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
