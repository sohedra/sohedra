<!--
  @component
  A text field that automatically works with Field. Renders an `<input>` element.
-->
<script lang="ts">
	import FieldControl from "../field/field-control.svelte";
	import type { InputProps } from "./input-types.js";

	// 1. Props
	let { value = $bindable(), ref = $bindable(null), ...rest }: InputProps = $props();
</script>

<FieldControl bind:value bind:ref {...rest} />
