<!-- A dialog written in a fieldset, with a fieldset of its own. -->
<script lang="ts">
	import { Button, Dialog, Fieldset } from "../../../../src/index.js";

	let { log = [], outer, inner }: { log?: string[]; outer?: boolean; inner?: boolean } = $props();
</script>

<Fieldset.Root disabled={outer}>
	<Button id="ask" onPress={() => void log.push("ask")}><text>Ask</text></Button>
	<Dialog.Root defaultOpen modal={false} disablePointerDismissal>
		<Dialog.Portal>
			<Dialog.Popup position="absolute" top={6}>
				<Button id="yes" onPress={() => void log.push("yes")}><text>Yes</text></Button>
				<Fieldset.Root disabled={inner}>
					<Button id="more" onPress={() => void log.push("more")}><text>More</text></Button>
				</Fieldset.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Fieldset.Root>
