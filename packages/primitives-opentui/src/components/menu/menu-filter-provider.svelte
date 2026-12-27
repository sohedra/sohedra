<!--
  @component
  Enables filtering for the menu it wraps. Add `Menu.Input` to the popup and place its items in
  `Menu.List`. Doesn't render its own element.

  To keep the query after the popup closes, call `eventDetails.cancel()` in `onValueChange` when
  the reason is `popup-close`.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import { MenuFilterProviderContext } from "./menu-context.js";
	import type { MenuFilterProviderProps } from "./menu-filter-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		filter,
		autoHighlight,
		locale,
		children,
	}: MenuFilterProviderProps = $props();

	// 2. Store and context
	// The Root directly inside reads the props and the query binding.
	MenuFilterProviderContext.set({
		props: () => ({ defaultValue, onValueChange, filter, autoHighlight, locale }),
		value: bound(
			() => value,
			(next) => (value = next),
		),
	});
</script>

{@render children?.()}
