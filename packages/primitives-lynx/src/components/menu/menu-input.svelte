<!--
  @component
  A search field that filters the menu items. Requires the menu to be wrapped in
  `Menu.FilterProvider`. Renders an `<input>` element.
-->
<script lang="ts">
	import { useFilterInput } from "../../foundation/filter/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { MenuInputProps } from "./menu-filter-types.js";
	import { menuFilterAction, menuFilterInputView, useMenuFilterPart } from "./menu-filter.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), ...rest }: MenuInputProps = $props();

	// 2. Store and context
	const { menu, filter } = useMenuFilterPart("Input");

	// 3. Shared behaviours
	const field = useFilterInput(menuFilterInputView(menu, filter), () => ({
		disabled: menu.disabled || disabled,
		onAction: (action, event) => menuFilterAction(menu, action, event),
	}));
</script>

<Part
	tag="input"
	bind:ref
	ignore-focus={false}
	state={filter.inputState}
	{...field.props}
	user={rest}
/>
