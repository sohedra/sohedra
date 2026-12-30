<!--
  @component
  Provides shared state to a series of radio buttons. Renders a `<view>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { RadioGroupStore } from "@sohedra/primitives-core/radio-group";

	import {
		FieldRootContext,
		FieldsetRootContext,
		fieldValidityMapping,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		DirectionContext,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { RadioGroupContext } from "./radio-group-context.js";
	import type { RadioGroupProps } from "./radio-group-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		readOnly,
		required,
		name,
		ref = $bindable(null),
		...rest
	}: RadioGroupProps<Value> = $props();

	// 2. Store and context
	const direction = DirectionContext.current();
	const { focus, order, scheduler } = lynxPlatform;
	const group = new RadioGroupStore<LynxTypes, Value>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			readOnly,
			required,
			name: name ?? undefined,
			form: undefined,
			rtl: direction.direction === "rtl",
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			order,
			leave: { focus: focus.record, scheduler },
		},
	);
	group.connect();
	group.roving.connect();
	RadioGroupContext.set(group);

	const attachment = attachmentProps(group.setRootElement);
</script>

<Part bind:ref state={group.state} attrs={fieldValidityMapping} {...attachment} user={rest} />
