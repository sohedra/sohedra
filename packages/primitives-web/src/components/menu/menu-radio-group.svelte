<!--
  @component
  Groups related radio items. Renders a `<div>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuRadioGroupStore } from "@sohedra/primitives-core/menu";

	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import {
		MenuFilterGroupContext,
		MenuGroupContext,
		MenuRadioGroupContext,
		MenuRootContext,
	} from "./menu-context.js";
	import type { MenuRadioGroupProps } from "./menu-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled = false,
		"aria-labelledby": ariaLabelledBy,
		ref = $bindable(null),
		...rest
	}: MenuRadioGroupProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	// A Menu.GroupLabel inside labels the group, as in Menu.Group, unless `aria-labelledby` is
	// given (a Menu.Group rendering this group passes its own, which may be unset); in a filterable
	// menu, a group the query left no items in hides.
	const store = new MenuRadioGroupStore<WebTypes, Value>(
		() => ({ defaultValue, onValueChange, disabled }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			labelId: sohedraId(uid, "label"),
			filter: MenuRootContext.getOr(null)?.filter?.matches ?? null,
		},
	);
	store.connect();
	// A context holds one group whatever its value type: items read the value as unknown, and the
	// view's method takes the item's value (as RadioGroupView's `setValue` does).
	MenuRadioGroupContext.set(store);
	MenuGroupContext.set(store.group.labelClaim);
	MenuFilterGroupContext.set(store.group);

	// 4. Own wiring
	const hidden = $derived(store.group.filterHidden || rest.hidden || undefined);
</script>

<Part
	tag="div"
	bind:ref
	state={store.state}
	role="group"
	aria-labelledby={ariaLabelledBy ?? store.group.labelClaim.current}
	aria-disabled={disabled || undefined}
	user={rest}
	after={{ hidden }}
/>
