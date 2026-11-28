<!--
  @component
  A native input element that automatically works with Field. Renders an `<input>` element.
-->
<script lang="ts">
	import { Field } from "../field/index.js";
	import type { InputProps } from "./input-types.js";

	// 1. Props
	let { value = $bindable(), ref = $bindable(null), ...rest }: InputProps = $props();
</script>

<Field.Control bind:value bind:ref {...rest} />
