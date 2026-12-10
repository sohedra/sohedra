<!--
  A RadioGroup bound to a value of the fixture's own that starts at `initial`, with radios `a` and
  `second` (each with a Radio.Indicator), and a button (`buttonText`) that sets the value to
  `next`: the selection changes from outside the radios.
-->
<script lang="ts">
	import RadioGroup from "#lib/components/radio-group/radio-group.svelte";
	import RadioIndicator from "#lib/components/radio/radio-indicator.svelte";
	import RadioRoot from "#lib/components/radio/radio-root.svelte";
	import type { RadioIndicatorProps } from "#lib/components/radio/radio-types.js";

	let {
		initial = "a",
		next = "b",
		second = "b",
		buttonText = "Close",
		indicator = {},
		secondIndicator = {},
	}: {
		initial?: string;
		next?: string;
		second?: string;
		buttonText?: string;
		indicator?: RadioIndicatorProps;
		secondIndicator?: RadioIndicatorProps;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);
</script>

<div>
	<button type="button" onclick={() => (value = next)}>{buttonText}</button>
	<RadioGroup bind:value>
		<RadioRoot value="a">
			<RadioIndicator data-testid="indicator-a" {...indicator} />
		</RadioRoot>
		<RadioRoot value={second}>
			<RadioIndicator data-testid="indicator-b" {...secondIndicator} />
		</RadioRoot>
	</RadioGroup>
</div>
