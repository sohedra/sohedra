<!--
  The canonical Radio: a Radio.Root (value "a") with the other props, sized for a real pointer, alone
  in a RadioGroup that takes `name`, `defaultValue` and `onValueChange`.
-->
<script lang="ts">
	import { RadioGroup, type RadioGroupProps } from "#lib/components/radio-group/index.js";
	import { Radio, type RadioIndicatorProps } from "#lib/components/radio/index.js";

	let {
		value = "a",
		name,
		defaultValue,
		onValueChange,
		indicator,
		style = "display: inline-block; width: 16px; height: 16px",
		...rootProps
	}: Record<string, unknown> &
		Pick<RadioGroupProps, "name" | "defaultValue" | "onValueChange"> & {
			style?: string;
			/** A Radio.Indicator (`data-testid="indicator"`) with these props. */
			indicator?: RadioIndicatorProps;
		} = $props();

	let inputRef: HTMLInputElement | null = $state(null);

	export function getInputRef() {
		return inputRef;
	}
</script>

<RadioGroup {name} {defaultValue} {onValueChange}>
	<Radio.Root {value} {style} {...rootProps} bind:inputRef>
		{#if indicator}
			<Radio.Indicator data-testid="indicator" {...indicator} />
		{/if}
	</Radio.Root>
</RadioGroup>
