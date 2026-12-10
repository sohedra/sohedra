<!--
  A 100px wide slider bound to a value of its own, with a button per entry of `buttons` that sets
  it, and a thumb per value: the demo takes its value from the test, not from a button on the page.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let {
		initial,
		buttons,
	}: {
		initial: number | number[];
		buttons: { label: string; value: number | number[] }[];
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: number | number[] = $state(initial);
</script>

{#each buttons as button (button.label)}
	<button onclick={() => (value = button.value)}>{button.label}</button>
{/each}
<Slider.Root bind:value min={0} max={100} style="width: 100px">
	<Slider.Control data-testid="control">
		<Slider.Track>
			<Slider.Indicator />
			{#each Array.isArray(initial) ? initial : [initial], index (index)}
				<Slider.Thumb data-testid="thumb" />
			{/each}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
