<!--
  A thumb's `bind:inputRef`, and a button that focuses the input through it: the demo binds no
  thumb's input.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let inputRef: HTMLInputElement | null | undefined = $state(null);
</script>

<Slider.Root defaultValue={50}>
	<Slider.Control>
		<Slider.Thumb bind:inputRef />
	</Slider.Control>
</Slider.Root>
<button
	onclick={() => {
		inputRef?.focus();
	}}
>
	Button
</button>
