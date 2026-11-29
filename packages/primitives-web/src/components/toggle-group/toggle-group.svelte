<!--
  @component
  Provides a shared state to a series of toggle buttons. Renders a `<div>` element.
-->
<script lang="ts" generics="Value extends string = string">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { ToggleGroupStore } from "@sohedra/primitives-core/toggle-group";

	import { CompositeRootContext, useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		DirectionContext,
		LTR,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "../toolbar/toolbar-context.js";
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
	const direction = DirectionContext.getOr(LTR);
	const toolbarRoot = ToolbarRootContext.getOr(null);
	const toolbarGroup = ToolbarGroupContext.getOr(null);
	const group = new ToggleGroupStore<WebTypes, Value>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			orientation,
			loopFocus,
			multiple,
			direction: direction.direction,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			// In a toolbar, the group's toggles are its items, disabled with it or its group.
			toolbar: toolbarRoot && {
				get disabled() {
					return toolbarRoot.disabled || (toolbarGroup?.disabled ?? false);
				},
			},
			order: webPlatform.order,
		},
	);
	group.connect();
	// Boundary: the context holds one store type; the group's value type never reaches its toggles.
	ToggleGroupContext.set(group as unknown as ToggleGroupStore<WebTypes>);
	if (group.roving) {
		CompositeRootContext.set(group.roving);
	}

	// 3. Shared behaviours
	// Outside a toolbar the arrow, Home and End keys move the tab stop between the toggles; inside
	// one, the toolbar's keys do.
	const roving = group.roving ? useRovingFocusRoot(group.roving) : null;
</script>

<Part tag="div" bind:ref state={group.state} role="group" {...roving?.props} user={rest} />
