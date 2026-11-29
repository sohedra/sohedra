<!--
  @component
  Provides a shared state to a series of checkboxes. Renders a `<div>` element.
-->
<script lang="ts">
	import { CheckboxGroupStore } from "@sohedra/primitives-core/checkbox-group";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		FieldsetRootContext,
		fieldValidityMapping,
		LabelableContext,
		NULL_FIELD,
		NULL_FIELDSET,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import { Part, type Props, type WebTypes } from "../../foundation/kernel/index.js";
	import { CheckboxGroupContext } from "./checkbox-group-context.js";
	import type { CheckboxGroupProps } from "./checkbox-group-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		allValues,
		disabled,
		id,
		ref = $bindable(null),
		...rest
	}: CheckboxGroupProps = $props();

	// 2. Store and context
	const group = new CheckboxGroupStore<WebTypes>(
		() => ({ defaultValue, onValueChange, allValues, disabled }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.getOr(NULL_FIELD),
			fieldset: FieldsetRootContext.getOr(NULL_FIELDSET),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
		},
	);
	group.connect();
	CheckboxGroupContext.set(group);

	// 4. Own wiring
	// Last in the merge chain: the field's descriptions after the user's own.
	const describedBy = (props: Props): Props => {
		const own = props["aria-describedby"];
		return {
			...props,
			"aria-describedby": group.labelable.describedBy(typeof own === "string" ? own : undefined),
		};
	};
</script>

<Part
	tag="div"
	bind:ref
	state={group.state}
	attrs={fieldValidityMapping}
	id={id ?? undefined}
	role="group"
	aria-labelledby={group.labelable.labelId}
	user={rest}
	after={describedBy}
/>
