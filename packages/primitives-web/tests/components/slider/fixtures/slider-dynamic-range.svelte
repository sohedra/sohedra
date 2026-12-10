<!--
  A controlled range slider with a thumb per value (`data-testid="thumb-<index>"`) and a button
  that replaces the value mid-gesture, which the demo has no way to do. With `follow`, the value
  follows the slider's changes; without it, the slider's changes are declined.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let {
		initial,
		button,
		follow = false,
		onValueChange,
		onValueCommitted,
	}: {
		initial: number[];
		button: { label: string; value: number[] };
		follow?: boolean;
		onValueChange?: SliderRootProps<number[]>["onValueChange"];
		onValueCommitted?: SliderRootProps<number[]>["onValueCommitted"];
	} = $props();

	// svelte-ignore state_referenced_locally
	let value: number[] = $state(initial);
</script>

<button type="button" onclick={() => (value = button.value)}>{button.label}</button>
<Slider.Root
	bind:value={
		() => value,
		(next) => {
			if (follow && next) {
				value = next;
			}
		}
	}
	min={0}
	max={100}
	{onValueChange}
	{onValueCommitted}
>
	<Slider.Control data-testid="control">
		{#each value as _, index (index)}
			<Slider.Thumb {index} data-testid={`thumb-${index}`} />
		{/each}
	</Slider.Control>
</Slider.Root>
