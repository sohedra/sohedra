<!--
  @component
  Groups all parts of the slider. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SliderValue } from "@sohedra/primitives-core/slider";

	/**
	 * A copy of `event` whose `target` is `{ value, name }`, so form libraries read the slider's
	 * value from `onValueChange`'s event. The original event keeps its target.
	 */
	function formEvent<E>(event: E, value: SliderValue, name: string | undefined): E {
		// Boundary: the store passes the platform's event as an opaque `E`; on the web it is an `Event`.
		const native = event as unknown as Event;
		const EventConstructor = native.constructor as typeof Event;
		const clone = new EventConstructor(native.type, native);
		Object.defineProperty(clone, "target", { writable: true, value: { value, name } });
		return clone as unknown as E;
	}
</script>

<script lang="ts" generics="Value extends number | readonly number[] = number | readonly number[]">
	import { bound, partId, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { SliderStore } from "@sohedra/primitives-core/slider";
	import type { Attachment } from "svelte/attachments";

	import { observeOrder } from "../../foundation/collection/index.js";
	import {
		FieldRootContext,
		fieldValidationProps,
		LabelableContext,
		NULL_FIELD,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import {
		activeElement,
		attachmentProps,
		contains,
		isHTMLElement,
		ownerDocument,
		Part,
		useDirection,
		webPlatform,
		type WebTypes,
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
		id: idProp,
		"aria-labelledby": ariaLabelledBy,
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
		form,
		orientation,
		step,
		largeStep,
		thumbAlignment,
		thumbCollisionBehavior,
		ref = $bindable(null),
		...rest
	}: SliderRootProps<Value> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const direction = useDirection();
	// The callbacks take the value as the slider's `Value`; the store passes any slider value.
	type Callback<D> = ((value: SliderValue, details: D) => void) | undefined;
	const slider = new SliderStore<WebTypes>(
		() => ({
			id,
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
			name,
			form,
			format,
			locale,
			ariaLabelledBy: ariaLabelledBy ?? undefined,
			direction: direction.current,
		}),
		{
			value: bound<SliderValue | undefined>(
				() => value,
				(next) => (value = next as Value),
			),
			field: FieldRootContext.getOr(NULL_FIELD),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			labelId: sohedraId(uid, "label"),
			platform: webPlatform,
			formEvent,
		},
	);
	slider.connect();
	slider.thumbs.connectOrder(observeOrder);
	SliderRootContext.set(slider);

	// 3. Shared behaviours
	// Last in the merge chain: the field's descriptions and validity.
	const validation = fieldValidationProps(slider.field, slider.labelable, slider);

	// 4. Own wiring
	const attachBlurOnDisable: Attachment<HTMLElement> = (root) => {
		// Blurs the focused thumb when the slider is disabled.
		// @workaround firefox-safari-focus-on-disabled kind=browser-bug delete-when="Firefox and Safari move focus off a control that becomes disabled"
		watch(
			() => slider.disabled,
			(isDisabled) => {
				if (!isDisabled) {
					return;
				}
				const active = activeElement(ownerDocument(root));
				if (contains(root, active) && isHTMLElement(active)) {
					active.blur();
				}
			},
		);
	};
	const attachments = attachmentProps(attachBlurOnDisable);
</script>

<Part
	tag="div"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	{id}
	role="group"
	aria-labelledby={slider.ariaLabelledBy}
	{...attachments}
	user={rest}
	after={validation}
/>
