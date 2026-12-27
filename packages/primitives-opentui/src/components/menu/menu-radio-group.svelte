<!--
  @component
  Groups related radio items. Renders a `<box>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuRadioGroupStore } from "@sohedra/primitives-core/menu";

	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { MenuRadioGroupContext } from "./menu-context.js";
	import type { MenuRadioGroupProps } from "./menu-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: MenuRadioGroupProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const store = new MenuRadioGroupStore<OpenTUITypes, Value>(
		() => ({ defaultValue, onValueChange, disabled }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			labelId: sohedraId(uid, "label"),
			filter: null,
		},
	);
	store.connect();
	// A context holds one group whatever its value type: items read the value as unknown.
	MenuRadioGroupContext.set(store);
</script>

<Part bind:ref state={store.state} user={rest} />
