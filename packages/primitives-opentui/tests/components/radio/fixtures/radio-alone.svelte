<!-- A radio in a field and in no group. -->
<script lang="ts">
	import { Field, Radio } from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let { disabled }: { log?: string[]; disabled?: boolean } = $props();
</script>

<Field.Root>
	{#snippet children({ state })}
		<Radio.Root id="radio" value="one" {disabled}>
			{#snippet children({ state })}<text>{state.checked ? "on" : "off"}</text>{/snippet}
		</Radio.Root>
		<text id="field says">{stateWords(state)}</text>
	{/snippet}
</Field.Root>
<input id="elsewhere" width={10} />
