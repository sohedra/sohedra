<!--
  @component
  An individual navigation menu item. Renders a `<li>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { NavigationMenuItemContext } from "./navigation-menu-context.js";
	import type {
		NavigationMenuItemProps,
		NavigationMenuItemState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { value, ref = $bindable(null), ...rest }: NavigationMenuItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	// Without a value, the item is told apart by a generated one.
	const fallbackValue = sohedraId(uid);
	NavigationMenuItemContext.set({
		get value() {
			return value ?? fallbackValue;
		},
	});
	const state: NavigationMenuItemState = {};
</script>

<Part tag="li" bind:ref {state} user={rest} />
