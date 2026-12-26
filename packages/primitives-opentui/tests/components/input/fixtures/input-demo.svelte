<!-- An input on its own, whose owner may refuse a change, and its value. -->
<script lang="ts">
	import { Input, type InputProps } from "../../../../src/index.js";

	let { value = $bindable(), ...input }: InputProps = $props();
</script>

<Input id="input" width={20} bind:value {...input} />
<text id="value">{value ?? "none"}</text>
