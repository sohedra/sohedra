<!-- An input on its own, whose owner may refuse a change, and its value. -->
<script lang="ts">
	import { Input, type InputProps } from "../../../../src/index.js";

	let { value = $bindable(), ...input }: InputProps = $props();
</script>

<Input data-testid="input" bind:value {...input} />
<text data-testid="value">{value ?? "none"}</text>
