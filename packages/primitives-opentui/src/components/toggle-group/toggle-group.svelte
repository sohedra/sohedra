<!--
  @component
  Provides a shared state to a series of toggle buttons. Renders a `<box>` element.
-->
<script lang="ts" generics="Value extends string = string">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { ToggleGroupStore } from "@sohedra/primitives-core/toggle-group";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { CompositeRootContext } from "../../foundation/composite/index.js";
	import {
		DirectionContext,
		flexDirectionOf,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { ToggleGroupContext } from "./toggle-group-context.js";
	import type { ToggleGroupProps } from "./toggle-group-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		orientation,
		loopFocus,
		multiple,
		ref = $bindable(null),
		...rest
	}: ToggleGroupProps<Value> = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");
	const group = new ToggleGroupStore<OpenTUITypes, Value>(
		() => ({ defaultValue, onValueChange, disabled, orientation, loopFocus, multiple, rtl }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			toolbar: null,
			toolbarGroup: null,
			order: usePlatform().order,
		},
	);
	group.connect();
	ToggleGroupContext.set(group);
	if (group.roving) {
		group.roving.connect();
		CompositeRootContext.set(group.roving);
		InCompositeContext.set(true);
	}
</script>

<Part
	bind:ref
	state={group.state}
	flexDirection={flexDirectionOf(group.orientation, rtl)}
	user={rest}
/>
