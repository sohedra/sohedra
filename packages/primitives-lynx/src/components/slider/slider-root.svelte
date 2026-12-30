<!--
  @component
  Groups all parts of the slider. Renders a `<view>` element.
-->
<script lang="ts" generics="Value extends number | readonly number[] = number | readonly number[]">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { SliderStore, type SliderValue } from "@sohedra/primitives-core/slider";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import {
		lynxPlatform,
		Part,
		useDirection,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import type {
		SliderRootChangeEventDetails,
		SliderRootCommitEventDetails,
		SliderRootProps,
	} from "./slider-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		onValueCommitted,
		disabled,
		format,
		locale,
		max,
		min,
		minStepsBetweenValues,
		name,
		orientation,
		step,
		largeStep,
		thumbAlignment,
		thumbCollisionBehavior,
		ref = $bindable(null),
		...rest
	}: SliderRootProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = useDirection();
	const rtl = $derived(direction.current === "rtl");
	// The callbacks take the value as the slider's `Value`; the store passes any slider value.
	type Callback<D> = ((value: SliderValue, details: D) => void) | undefined;
	const slider = new SliderStore<LynxTypes>(
		() => ({
			id: sohedraId(uid),
			defaultValue,
			onValueChange: onValueChange as Callback<SliderRootChangeEventDetails>,
			onValueCommitted: onValueCommitted as Callback<SliderRootCommitEventDetails>,
			disabled,
			min,
			max,
			step,
			largeStep,
			minStepsBetweenValues,
			orientation,
			thumbCollisionBehavior,
			thumbAlignment,
			name: name ?? undefined,
			form: undefined,
			format,
			locale,
			ariaLabelledBy: undefined,
			rtl,
		}),
		{
			value: bound<SliderValue | undefined>(
				() => value,
				(next) => (value = next as Value),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			platform: lynxPlatform,
			formEvent: (event) => event,
		},
	);
	slider.connect();
	SliderRootContext.set(slider);
</script>

<Part bind:ref state={slider.state} attrs={sliderStateMapping} user={rest} />
