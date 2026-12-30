<!--
  @component
  Groups all parts of the slider. Renders a `<box>` element.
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
		DirectionContext,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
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
		thumbCollisionBehavior,
		ref = $bindable(null),
		...rest
	}: SliderRootProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");
	// The callbacks take the value as the slider's `Value`; the store passes any slider value.
	type Callback<D> = ((value: SliderValue, details: D) => void) | undefined;
	const slider = new SliderStore<OpenTUITypes>(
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
			// Half a cell can't hang over the control's end.
			thumbAlignment: "edge",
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
			platform: usePlatform(),
			formEvent: (event) => event,
		},
	);
	slider.connect();
	SliderRootContext.set(slider);
</script>

<Part bind:ref state={slider.state} user={rest} />
