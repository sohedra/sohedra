<!--
  @component
  Enables filtering for the select it wraps. Add `Select.Input` to the popup and place its items in
  `Select.List`. Doesn't render its own HTML element.

  To keep the query after the popup closes, call `eventDetails.cancel()` in `onValueChange` when
  the reason is `popup-close`.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import { SelectFilterProviderContext } from "./select-context.js";
	import type { SelectFilterProviderProps } from "./select-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		filter,
		autoHighlight,
		locale,
		children,
	}: SelectFilterProviderProps = $props();

	// 2. Store and context
	// The Root directly inside reads the props and the query binding.
	SelectFilterProviderContext.set({
		props: () => ({ defaultValue, onValueChange, filter, autoHighlight, locale }),
		value: bound(
			() => value,
			(next) => (value = next),
		),
	});
</script>

{@render children?.()}
