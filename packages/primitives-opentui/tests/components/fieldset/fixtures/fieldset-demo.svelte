<!-- A fieldset with a text field and a switch in it. -->
<script lang="ts">
	import { Fieldset, Input, Switch } from "../../../../src/index.js";

	let { disabled }: { disabled?: boolean } = $props();
</script>

<Fieldset.Root {disabled}>
	<Fieldset.Legend id="legend"><text>Contact</text></Fieldset.Legend>
	<Input id="input" width={20} />
	<Switch.Root id="switch"
		>{#snippet children({ state })}<text id="switch-state">{state.checked ? "on" : "off"}</text
			>{/snippet}</Switch.Root
	>
</Fieldset.Root>
