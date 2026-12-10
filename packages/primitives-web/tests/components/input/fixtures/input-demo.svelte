<!--
  The canonical Input: an Input with every prop the test passes, named "Input" unless the test
  names it, with its value bound (`getValue()` reads it).
-->
<script lang="ts">
	import { Input, type InputProps } from "#lib/components/input/index.js";

	let { value = $bindable(), ...props }: InputProps = $props();

	export function getValue() {
		return value;
	}
</script>

<Input aria-label="Input" {...props} bind:value />
