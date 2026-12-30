<script lang="ts">
	import { Autocomplete, Dialog } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Dialog.Root defaultOpen onOpenChange={(_, { reason }) => void log.push(`dialog:${reason}`)}>
	<Dialog.Portal>
		<Dialog.Popup>
			<Autocomplete.Root
				defaultValue="docs"
				onValueChange={(value, { reason }) => void log.push(`"${value}":${reason}`)}
			>
				<Autocomplete.Input id="input" width={10} />
			</Autocomplete.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
