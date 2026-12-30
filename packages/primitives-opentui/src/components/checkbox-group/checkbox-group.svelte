<!--
  @component
  Provides a shared state to a series of checkboxes. Renders a `<box>` element.
-->
<script lang="ts">
	import { CheckboxGroupStore } from "@sohedra/primitives-core/checkbox-group";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { CheckboxGroupContext } from "./checkbox-group-context.js";
	import type { CheckboxGroupProps } from "./checkbox-group-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		allValues,
		disabled,
		ref = $bindable(null),
		...rest
	}: CheckboxGroupProps = $props();

	// 2. Store and context
	const group = new CheckboxGroupStore<OpenTUITypes>(
		() => ({ defaultValue, onValueChange, allValues, disabled }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
		},
	);
	group.connect();
	CheckboxGroupContext.set(group);
</script>

<Part bind:ref state={group.state} user={rest} />
