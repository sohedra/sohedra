<!-- A dialog written in a fieldset, with a fieldset of its own. -->
<script lang="ts">
	import { Button, Dialog, Fieldset } from "../../../../src/index.js";

	let {
		log = [],
		isOff = false,
		isInnerOff = false,
	}: {
		/** What the app is told. */
		log?: string[];
		/** Whether the fieldset around the dialog is off. */
		isOff?: boolean;
		/** Whether the one in the dialog is. */
		isInnerOff?: boolean;
	} = $props();
</script>

{#snippet button(id: string)}
	<Button data-testid={id} ontap={() => void log.push(id)}><text>{id}</text></Button>
{/snippet}

<Fieldset.Root disabled={isOff}>
	{@render button("ask")}
	<Dialog.Root defaultOpen modal={false} disablePointerDismissal>
		<Dialog.Portal>
			<Dialog.Popup>
				{@render button("yes")}
				<Fieldset.Root disabled={isInnerOff}>{@render button("more")}</Fieldset.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Fieldset.Root>
