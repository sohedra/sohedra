<!--
  @component
  Groups all parts of the number field and manages its state. Renders a `<view>` element.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldStore } from "@sohedra/primitives-core/number-field";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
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
	const numberField = new NumberFieldStore<LynxTypes>(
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
			name: name ?? undefined,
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
			platform: lynxPlatform,
		},
	);
	numberField.connect();
	NumberFieldRootContext.set(numberField);
</script>

<Part bind:ref state={numberField.state} attrs={numberFieldStateMapping} user={rest} />
