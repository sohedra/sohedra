<!--
  @component
  Groups all parts of the number field and manages its state. Renders a `<box>` element.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldStore } from "@sohedra/primitives-core/number-field";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part, usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldRootProps } from "./number-field-types.js";

	// 1. Props
	let {
		min,
		max,
		smallStep,
		step,
		largeStep,
		required,
		disabled,
		readOnly,
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		onValueCommitted,
		allowWheelScrub,
		snapOnStep,
		allowOutOfRange,
		format,
		locale,
		ref = $bindable(null),
		...rest
	}: NumberFieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const numberField = new NumberFieldStore<OpenTUITypes>(
		() => ({
			id: undefined,
			defaultValue,
			onValueChange,
			onValueCommitted,
			min,
			max,
			step,
			smallStep,
			largeStep,
			required,
			disabled,
			readOnly,
			name,
			form: undefined,
			allowWheelScrub,
			snapOnStep,
			allowOutOfRange,
			format,
			locale,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			defaultId: sohedraId(uid),
			platform: usePlatform(),
		},
	);
	numberField.connect();
	NumberFieldRootContext.set(numberField);
</script>

<Part bind:ref state={numberField.state} user={rest} />
