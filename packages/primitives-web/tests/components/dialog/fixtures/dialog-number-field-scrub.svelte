<!-- A non-modal dialog, open from the start, whose popup holds a NumberField with a ScrubArea. -->
<script lang="ts">
	import { NumberField } from "#lib/components/number-field/index.js";

	import DialogVariantsPlain from "./dialog-variants-plain.svelte";
</script>

{#snippet children()}
	<NumberField.Root defaultValue={100}>
		<NumberField.ScrubArea data-testid="scrub-area">
			<span>Amount</span>
		</NumberField.ScrubArea>
		<NumberField.Input aria-label="Amount" />
	</NumberField.Root>
{/snippet}

<DialogVariantsPlain
	variant="contained"
	rootProps={{ defaultOpen: true, modal: false }}
	popupChildren={children}
/>
