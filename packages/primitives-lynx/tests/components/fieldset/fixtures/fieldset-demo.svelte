<!-- A fieldset with a text field and a switch in it. -->
<script lang="ts">
	import { Fieldset, Input, Switch } from "../../../../src/index.js";

	let { disabled }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<Fieldset.Legend data-testid="legend"><text>Contact</text></Fieldset.Legend>
	<Input data-testid="input" />
	<Switch.Root data-testid="switch"
		>{#snippet children({ state })}<text data-testid="switch-state"
				>{state.checked ? "on" : "off"}</text
			>{/snippet}</Switch.Root
	>
</Fieldset.Root>
