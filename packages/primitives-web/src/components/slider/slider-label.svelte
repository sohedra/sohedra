<!--
  @component
  An accessible label that is automatically associated with the slider thumbs. Renders a `<div>`
  element.
-->
<script lang="ts">
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import {
		closest,
		getElementByIdFrom,
		getTargetElement,
		isHTMLElement,
		Part,
		useClaimedId,
	} from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { thumbInput } from "./slider-thumb-elements.js";
	import type { SliderLabelProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...props }: SliderLabelProps = $props();

	// The label's id is the root's: an `id` given anyway (untyped) is dropped.
	const { id: _id, ...rest } = $derived(props as typeof props & { id?: string });

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Label");

	// 3. Shared behaviours
	// The slider and the labelable it is in name this id from the first render on, and after mount
	// only while the element is in the document.
	const claimed = useClaimedId(slider.labelClaim, () => ({ id: slider.rootLabelId }), {
		defaultId: slider.rootLabelId,
	});

	// 4. Own wiring
	// A click focuses the labelled control with a visible focus ring: the labelable's control, else
	// the slider's only thumb. Clicks on nested form controls are left alone, and a double click
	// selects no text.
	const onclick: MouseEventHandler<HTMLDivElement> = (event) => {
		if (closest(getTargetElement(event), "button,input,select,textarea")) {
			return;
		}
		if (!event.defaultPrevented && event.detail > 1) {
			event.preventDefault();
		}
		const controlId = slider.labelable.controlId;
		const control = controlId ? getElementByIdFrom(event.currentTarget, controlId) : null;
		const thumbs = slider.thumbs.elements.filter((thumb) => thumbInput(thumb));
		const target = isHTMLElement(control)
			? control
			: thumbs.length === 1
				? thumbInput(thumbs[0])
				: null;
		target?.focus({ focusVisible: true } as FocusOptions);
	};
	const onpointerdown: PointerEventHandler<HTMLDivElement> = (event) => event.preventDefault();
</script>

<Part
	tag="div"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	{...claimed.props}
	{onclick}
	{onpointerdown}
	user={rest}
/>
