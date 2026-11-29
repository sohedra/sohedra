<!--
  A RadioGroup of two radios directly in a Fieldset.Root, with no Field around it, which the demo
  doesn't render. Sized so a real pointer can press them.
-->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import { Radio } from "#lib/components/radio/index.js";

	let { disabled = false }: { disabled?: boolean } = $props();
	const SIZED = "display: inline-block; width: 16px; height: 16px";
</script>

<Fieldset.Root {disabled}>
	<RadioGroup name="pet" defaultValue="a" data-testid="group">
		<Radio.Root value="a" style={SIZED} data-testid="radio-a" />
		<Radio.Root value="b" style={SIZED} data-testid="radio-b" />
	</RadioGroup>
</Fieldset.Root>
