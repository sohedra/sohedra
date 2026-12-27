<!--
  @component
  A search field that filters the select items. Requires the select to be wrapped in
  `Select.FilterProvider`. Renders an `<input>` element.
-->
<script lang="ts">
	import { useFilterInput } from "../../foundation/filter/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { selectFilterAction, useSelectFilterPart } from "./select-filter.js";
	import type { SelectInputProps } from "./select-types.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), ...rest }: SelectInputProps = $props();

	// 2. Store and context
	const { select, filter } = useSelectFilterPart("Input");

	// 3. Shared behaviours
	const field = useFilterInput(filter, () => ({
		disabled: select.disabled || disabled,
		onAction: (action, event) => selectFilterAction(select, action, event),
	}));
</script>

<Part
	tag="input"
	bind:ref
	ignore-focus={false}
	state={{ highlighted: filter.modality.highlighted }}
	{...field.props}
	user={rest}
/>
