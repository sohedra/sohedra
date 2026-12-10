<!--
  @component
  A native input element that automatically works with Field. Renders an `<input>` element.
-->
<script lang="ts">
	// The file itself, not the namespace: `<Field.Control>` would add a block to the server HTML.
	import FieldControl from "../field/field-control.svelte";
	import type { InputProps } from "./input-types.js";

	// 1. Props
	let { value = $bindable(), ref = $bindable(null), ...rest }: InputProps = $props();
</script>

<FieldControl bind:value bind:ref {...rest} />
