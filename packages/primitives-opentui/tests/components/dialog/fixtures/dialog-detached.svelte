<!-- Two triggers away from the dialog they open by a handle, each with its own file. -->
<script lang="ts">
	import { Dialog } from "../../../../src/index.js";

	const handle = Dialog.createHandle<string>();
</script>

<Dialog.Trigger id="one" {handle} payload="notes.txt"><text>One</text></Dialog.Trigger>
<Dialog.Trigger id="two" {handle} payload="plan.md"><text>Two</text></Dialog.Trigger>
<Dialog.Root {handle}>
	{#snippet children({ payload })}
		<Dialog.Portal>
			<Dialog.Popup id="popup"><text id="file">{payload}</text></Dialog.Popup>
		</Dialog.Portal>
	{/snippet}
</Dialog.Root>
