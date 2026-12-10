<!--
  The canonical Checkbox: a Checkbox.Root with every prop the test passes, sized so a real pointer
  can press it, and with `indicator` a Checkbox.Indicator (`data-testid="indicator"`) with those
  props. `getInputRef()` reads `bind:inputRef`.
-->
<script lang="ts">
	import {
		Checkbox,
		type CheckboxIndicatorProps,
		type CheckboxRootProps,
	} from "#lib/components/checkbox/index.js";

	let {
		indicator,
		style = "display: inline-block; width: 16px; height: 16px",
		...rootProps
	}: CheckboxRootProps & { indicator?: CheckboxIndicatorProps } = $props();

	let inputRef: HTMLInputElement | null = $state(null);

	export function getInputRef() {
		return inputRef;
	}
</script>

<Checkbox.Root {style} {...rootProps} bind:inputRef>
	{#if indicator}
		<Checkbox.Indicator data-testid="indicator" {...indicator} />
	{/if}
</Checkbox.Root>
